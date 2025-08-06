import 'dotenv/config';
import nodemailer from 'nodemailer';

const sendEmail = async (to, subject, htmlContent, attachmentPath = null) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });

    const mailOptions = {
        from: `"Admin Travel" <${process.env.SMTP_USER}>`,
        to,
        subject,
        html: htmlContent,
        attachments: [],
    };

    if (attachmentPath) {
        mailOptions.attachments.push({
            filename: attachmentPath.split('/').pop(),
            path: attachmentPath,
        });
    }

    await transporter.sendMail(mailOptions);
};

export default sendEmail;
