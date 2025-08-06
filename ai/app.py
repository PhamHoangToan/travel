from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime, timedelta
from dateutil.parser import isoparse
import traceback
import httpx

from openai import OpenAI
import os
# === Cấu hình ===

app = Flask(__name__)
CORS(app)




def calculate_distance(lat1, lon1, lat2, lon2):
    """Tính khoảng cách đơn giản giữa hai điểm (kinhDo, viDo) bằng công thức Haversine (giả định)."""
    from math import radians, sin, cos, sqrt, atan2
    R = 6371  # Bán kính Trái Đất (km)
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    return R * c





import google.generativeai as genai


genai.configure(api_key="")


model = genai.GenerativeModel("models/gemini-2.5-flash")

def generate_daily_activities_with_gpt(destination: str, date: str, preferences: str, destinations: list) -> list:
    preference_keywords = preferences.lower().split(',') if preferences else []
    
    relevant_destinations = [
        d for d in destinations
        if destination.lower() in d.get('tenDiaDiem', '').lower()
        and (
            not preferences
            or any(kw.strip() in d.get('loaiDiaDiem', '').lower() for kw in preference_keywords)
            or any(kw.strip() in d.get('moTa', '').lower() for kw in preference_keywords)
        )
    ]

    relevant_destinations = sorted(
        relevant_destinations,
        key=lambda x: x.get('doPhoBien', 0),
        reverse=True
    )[:3]

    prompt = (
        f"Tôi là khách du lịch đến {destination} vào ngày {date}.\n"
        f"Tôi yêu thích: {preferences}.\n"
        f"Các địa điểm có sẵn:\n"
    )
    for d in relevant_destinations:
        prompt += (
            f"- {d.get('tenDiaDiem')} ({d.get('loaiDiaDiem', 'Khác')}, "
            f"mô tả: {d.get('moTa', 'Không có mô tả')}, "
            f"thời gian mở cửa: {d.get('thoiGianMoCua', 'Cả ngày')}, "
            f"chi phí: {d.get('chiPhiThamQuan', 0)} VND)\n"
        )

    prompt += (
        "\nBạn có thể đề xuất lịch trình 1 ngày với 2-3 hoạt động thú vị, ưu tiên các địa điểm trên không?\n"
        "Mỗi hoạt động viết trên 1 dòng, không đánh số. Viết bằng tiếng Việt."
    )

    try:
        response = model.generate_content(prompt)
        output = response.text.strip()
        return [line.strip() for line in output.split('\n') if line.strip()]
    except Exception as e:
        print("Gemini API Error:", str(e))
        return [
            f"Tham quan {d.get('tenDiaDiem')} ({d.get('thoiGianMoCua', 'Cả ngày')}, chi phí: {d.get('chiPhiThamQuan', 0)} VND)"
            for d in relevant_destinations
        ] if relevant_destinations else [
            f"Khám phá tự do tại {destination}",
            f"Thưởng thức ẩm thực đặc sản tại {destination}",
            f"Thư giãn tại một quán cà phê nổi tiếng ở {destination}"
        ]

from flask import jsonify, request
from dateutil.parser import isoparse
from datetime import timedelta
import traceback
from pymongo import MongoClient
client = MongoClient("mongodb://localhost:27017/")
db = client["thuctap"]  
@app.route('/api/ai/plan', methods=['POST'])
def ai_plan_trip():
    try:
        from bson import ObjectId
        content = request.json
        destination = content.get('destination')
        start_date_str = content.get('startDate')
        end_date_str = content.get('endDate')
        preferences = content.get('preferences', '')
        budget = content.get('budget', None)
        data = content.get('data', {})

        print(f"[LOG] Dữ liệu đầu vào: {content}")

        if not destination or not start_date_str or not end_date_str:
            return jsonify({'success': False, 'message': 'Thiếu thông tin đầu vào'}), 400

        start_date = isoparse(start_date_str).replace(tzinfo=None)
        end_date = isoparse(end_date_str).replace(tzinfo=None)

        if end_date < start_date:
            return jsonify({'success': False, 'message': 'Ngày kết thúc phải sau ngày bắt đầu'}), 400

        cars = [
            car for car in data.get('cars', [])
            if not car.get('isLocked', False)
            and destination.lower() in car.get('diaDiemDon', '').lower()
            and isoparse(car.get('ngayBatDau')).replace(tzinfo=None) <= start_date
            and isoparse(car.get('ngayKetThuc')).replace(tzinfo=None) >= end_date
        ]

        hotels = [
            hotel for hotel in data.get('hotels', [])
            if not hotel.get('isLocked', False)
            and hotel.get('trangThai') == 'true'
            and hotel.get('soPhong', 0) > 0
            and destination.lower() in hotel.get('diaChi', '').lower()
        ]
        from bson import ObjectId
        print(f" Looking for city with name: {destination}")
        print(" Available cities in DB:")
        for city in db.thanhpho.find():
            print(f" - {city['tenThanhPho']}")


        
        selected_destinations = content.get("selected_destinations", [])
        print(f" selected_destinations (from request): {selected_destinations}")

       
        city_doc = None
        if not selected_destinations:
            city_doc = db.thanhpho.find_one({"tenThanhPho": destination})
#              city_doc = await City.findOne({
#   tenThanhPho: { $regex: `^${destination.trim()}$`, $options: 'i' }
# });

            print(f"Found city_doc: {city_doc}")

            if city_doc:
                
                destination_docs = list(db.diadiemdulich.find({"thanhPhoId": city_doc["_id"]}))
                selected_destinations = [str(d["_id"]) for d in destination_docs]
                print(f" Auto-fetched selected_destinations: {selected_destinations}")

      
        try:
            selected_object_ids = [ObjectId(dest_id) for dest_id in selected_destinations]
            print(f"selected_object_ids (converted to ObjectId): {selected_object_ids}")
        except Exception as e:
            print(f"Error converting to ObjectId: {e}")
            return jsonify({"error": f"Invalid ObjectId in selected_destinations: {e}"}), 400

        
        destinations = list(db.diadiemdulich.find({"_id": {"$in": selected_object_ids}}))
        print(f" Found destinations in DB: {len(destinations)} items")

       
        thanh_pho_ids = list({d["thanhPhoId"] for d in destinations if "thanhPhoId" in d})
        print(f"Extracted thanhPhoIds: {thanh_pho_ids}")

        
        cities = list(db.thanhpho.find({"_id": {"$in": thanh_pho_ids}}))
        city_dict = {str(city["_id"]): city["tenThanhPho"] for city in cities}
        print(f" Found cities: {city_dict}")

       
        destination_ids = [d["_id"] for d in destinations]

       
        itinerary_templates = [
            t for t in data.get('itineraryTemplates', [])
            if "diaDiem" in t
            and ObjectId(t["diaDiem"]) in destination_ids
            and t.get('soNgay', 0) <= (end_date - start_date).days + 1
        ]
        print(f" Filtered itinerary templates: {len(itinerary_templates)}")


        # B8: Nếu không tìm thấy gì, trả về lỗi
        if not hotels and not destinations:
            return jsonify({
                'success': False,
                'message': 'Không tìm thấy dịch vụ hoặc địa điểm phù hợp cho điểm đến và thời gian yêu cầu'
            }), 404


        # Tạo lịch trình
        itinerary = []
        total_cost = 0
        preference_keywords = [kw.strip() for kw in preferences.lower().split(',')]

        filtered_destinations = [
            d for d in destinations
            if any(kw in d.get('moTa', '').lower() or kw in d.get('loaiDiaDiem', '').lower()
                   for kw in preference_keywords)
        ]
        selected_destinations_data = filtered_destinations if filtered_destinations else destinations

        destination_costs = {
            "Dinh Độc Lập": 40000,
            "Phố đi bộ Nguyễn Huệ": 0,
            "Công viên Tao Đàn": 0,
            "Thư giãn tại quán cà phê rooftop": 0,
            "Tham quan Bảo tàng Thành phố": 30000
        }

        # Ngày 1
        day_1_activities = [f"Tự túc di chuyển đến {destination}"]
        selected_hotel = next((h for h in hotels if h.get('tenKS') == 'The Reverie Saigon'), None)
        if not selected_hotel and hotels:
            selected_hotel = max(hotels, key=lambda x: (x.get('soSao', 0), -x.get('gia', 0)))
        if selected_hotel:
            hotel_cost = selected_hotel.get('gia', 0) * (end_date - start_date).days
            day_1_activities.append(
                f"Nhận phòng tại khách sạn {selected_hotel.get('tenKS')} "
                f"({selected_hotel.get('soSao')} sao, {selected_hotel.get('gia')} VND/đêm)"
            )
            total_cost += hotel_cost
        day_1_activities.append("Thư giãn và nghỉ ngơi nhẹ.")
        itinerary.append({'day': 1, 'activities': day_1_activities})

        # Ngày 2 → N
        num_days = (end_date - start_date).days
        selected_car = None
        selected_template = None
        for i in range(1, num_days):
            day_num = i + 1
            activities = []

            relevant_templates = [
                t for t in itinerary_templates
                if t.get('soNgay', 0) >= day_num
            ]
            if relevant_templates:
                selected_template = sorted(
                    relevant_templates,
                    key=lambda x: sum(
                        1 for d in x.get('lichTrinhTheoNgay', [])
                        for a in d.get('hoatDong', [])
                        if any(p in a.get('moTa', '').lower() for p in preference_keywords)
                    ),
                    reverse=True
                )[0]

                day_data = next((d for d in selected_template.get('lichTrinhTheoNgay', []) if d.get('ngay') == day_num), None)
                if day_data:
                    for act in day_data.get('hoatDong', []):
                        name = act.get('ten', '')
                        cost = destination_costs.get(name, 0)
                        activities.append(
                            f"{name} tại {act.get('diaChi')} "
                            f"({act.get('moTa')}, thời gian: {act.get('thoiGianDuKien')} giờ, chi phí: {cost} VND)"
                        )
                        total_cost += cost
            else:
                gpt_activities = generate_daily_activities_with_gpt(
                    destination=destination,
                    date=(start_date + timedelta(days=i)).strftime("%d/%m/%Y"),
                    preferences=preferences,
                    destinations=destinations
                )
                activities.extend(gpt_activities)

            if cars:
                selected_car = next((c for c in cars if c.get('tenXe') == 'Toyota Camry'), None)
                if not selected_car:
                    selected_car = sorted(cars, key=lambda x: x.get('giaTheoNgay', 0))[0]
                activities.append(f"Thuê xe {selected_car['tenXe']} ({selected_car['giaTheoNgay']} VND/ngày)")
                total_cost += selected_car['giaTheoNgay']

            itinerary.append({'day': day_num, 'activities': activities})

        # Ngày cuối
        last_activities = []
        if selected_destinations_data:
            dest = selected_destinations_data[0]
            name = dest.get('tenDiaDiem')
            cost = destination_costs.get(name, 0)
            last_activities.append(f"Tham quan {name} ({dest.get('moTa')}, chi phí: {cost} VND)")
            total_cost += cost
        if selected_hotel:
            last_activities.append(f"Trả phòng khách sạn {selected_hotel.get('tenKS')}")
        last_activities.append(f"Tạm biệt {destination} và lên đường trở về")
        itinerary.append({'day': num_days + 1, 'activities': last_activities})

        # Chuẩn hóa hình ảnh
        if selected_hotel and selected_hotel.get('hinhAnh'):
            selected_hotel['hinhAnh'] = f"/uploads/{selected_hotel['hinhAnh'].split('/uploads/')[-1]}"
        if selected_car and selected_car.get('hinhAnh'):
            selected_car['hinhAnh'] = f"/uploads/{selected_car['hinhAnh'].split('/uploads/')[-1]}"
        for dest in selected_destinations_data:
            if dest.get('hinhAnh'):
                dest['hinhAnh'] = [f"/uploads/{img.split('/uploads/')[-1]}" for img in dest['hinhAnh']]

        return jsonify({
            'success': True,
            'destination': destination,
            'from': start_date.isoformat(),
            'to': end_date.isoformat(),
            'itinerary': itinerary,
            'total_cost': total_cost,
            'selected_hotel': selected_hotel,
            'selected_car': selected_car,
            'selected_destinations': selected_destinations_data,
            'selected_itinerary_template': selected_template,
            'selected_cabin': None
        })

    except Exception as e:
        print("Lỗi xử lý /api/ai/plan:", str(e))
        traceback.print_exc()
        return jsonify({'success': False, 'message': 'AI xử lý lỗi', 'error': str(e)}), 500


@app.route('/api/ai/parse-trip', methods=['POST'])
def parse_trip_request():
    try:
        import re
        import traceback
        from dateutil import parser as date_parser
        from datetime import datetime, timedelta

        text = request.json.get('text', '').strip()

        result = {
            'destination': '',
            'startDate': '',
            'endDate': '',
            'preferences': '',
            'numDays': 0,
            'budget': None
        }

        # === Đích đến ===
        # Tránh bắt nhầm 'đến ngày 20/8' là địa điểm
        match_dest = re.search(
            r"(?:đến|tới|du lịch|tham quan)\s+(?!ngày|tháng)(TP\.?\s*HCM|TP\.?\s*Hồ Chí Minh|[A-ZĐ][^\d\n,\.]*)",
            text, re.IGNORECASE
        )
        if match_dest:
            raw_dest = match_dest.group(1).strip()
            # Loại bỏ từ dư sau tên địa điểm nếu có
            cleaned_dest = re.sub(r"(từ|vào)?\s*ngày.*$", "", raw_dest, flags=re.IGNORECASE).strip()
            result['destination'] = cleaned_dest

        start = end = None
        current_year = datetime.now().year

        # === Khoảng ngày đầy đủ có năm ===
        match_date_range = re.search(
            r"từ\s+ngày\s+(\d{1,2}/\d{1,2}/\d{4})\s+(?:đến|tới)\s+ngày\s+(\d{1,2}/\d{1,2}/\d{4})",
            text, re.IGNORECASE
        )
        if match_date_range:
            start = date_parser.parse(match_date_range.group(1), dayfirst=True)
            end = date_parser.parse(match_date_range.group(2), dayfirst=True)
            result['startDate'] = start.strftime('%Y-%m-%dT00:00:00')
            result['endDate'] = end.strftime('%Y-%m-%dT00:00:00')
            result['numDays'] = (end - start).days + 1
        else:
            # === Khoảng ngày không có năm ===
            match_date_range_short = re.search(
                r"từ\s+ngày\s+(\d{1,2}/\d{1,2})\s+(?:đến|tới)\s+(\d{1,2}/\d{1,2})",
                text, re.IGNORECASE
            )
            if match_date_range_short:
                start = date_parser.parse(f"{match_date_range_short.group(1)}/{current_year}", dayfirst=True)
                end = date_parser.parse(f"{match_date_range_short.group(2)}/{current_year}", dayfirst=True)
                result['startDate'] = start.strftime('%Y-%m-%dT00:00:00')
                result['endDate'] = end.strftime('%Y-%m-%dT00:00:00')
                result['numDays'] = (end - start).days + 1
            else:
                # === Ngày đơn ===
                match_single_date = re.search(r"ngày\s+(\d{1,2}/\d{1,2}/\d{4})", text)
                if match_single_date:
                    start = date_parser.parse(match_single_date.group(1), dayfirst=True)
                    result['startDate'] = start.strftime('%Y-%m-%dT00:00:00')

        # === Số ngày ===
        match_num_days = re.search(r"(\d+)\s+ngày", text, re.IGNORECASE)
        if match_num_days:
            result['numDays'] = int(match_num_days.group(1))

        # === Tính toán ngày kết thúc nếu cần ===
        if start:
            if result['numDays'] and not result['endDate']:
                end = start + timedelta(days=result['numDays'] - 1)
                result['endDate'] = end.strftime('%Y-%m-%dT00:00:00')
            elif not result['endDate']:
                end = start
                result['endDate'] = end.strftime('%Y-%m-%dT00:00:00')
                result['numDays'] = 1
        elif end and not result['startDate']:
            start = end
            result['startDate'] = start.strftime('%Y-%m-%dT00:00:00')
            result['numDays'] = 1

        # === Sở thích ===
        match_pref = re.search(r"(?:yêu thích|thích|ưu tiên|mong muốn):?\s*(.+?)(?:\.|$)", text, re.IGNORECASE)
        if match_pref:
            result['preferences'] = match_pref.group(1).strip()

        # === Ngân sách ===
        match_budget = re.search(r"ngân sách\s*(\d+)(?:\s*triệu)?\s*VND", text, re.IGNORECASE)
        if match_budget:
            result['budget'] = int(match_budget.group(1)) * (
                1000000 if 'triệu' in match_budget.group(0).lower() else 1
            )

        print("Kết quả phân tích từ AI /parse-trip:", result)
        return jsonify(result)

    except Exception as e:
        print("Lỗi xử lý /api/ai/parse-trip:", str(e))
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500



if __name__ == '__main__':
    app.run(debug=True)
