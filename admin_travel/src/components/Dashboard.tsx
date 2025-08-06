import React, { useState } from "react";
import {
  Box,
  Grid,
  Typography,
  Card,
  CardContent,
  Menu,
  MenuItem,
  Avatar,
  IconButton,
  ListItemIcon,
} from "@mui/material";
import { AccountCircle, Settings, Logout, Notifications, Help } from "@mui/icons-material";
import { ResponsiveContainer, Cell, Pie, PieChart } from "recharts";

const data = [
  { name: "Hotels", value: 400 },
  { name: "Airlines", value: 300 },
  { name: "Customers", value: 300 },
  { name: "Hotel Owners", value: 200 },
  { name: "Other", value: 100 },
];

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#A569BD"];

const Dashboard = () => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  return (
    <Box sx={{ padding: 3, backgroundColor: "#1E1E2F", color: "white", minHeight: "100vh" }}>
      {/* Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
        <Typography variant="h4">Dashboard</Typography>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Notifications sx={{ color: "white", marginRight: 2 }} />
          <IconButton onClick={handleMenuClick} sx={{ color: "white" }}>
            <Avatar alt="John Carter" src="/path-to-avatar.jpg" />
          </IconButton>
        </Box>
      </Box>

      {/* User Menu */}
      <Menu anchorEl={anchorEl} open={open} onClose={handleMenuClose} PaperProps={{ sx: { backgroundColor: "#2C2C3D", color: "white", minWidth: 200 } }}>
        <Box sx={{ padding: 2, textAlign: "center" }}>
          <Avatar alt="John Carter" src="/path-to-avatar.jpg" sx={{ margin: "0 auto", width: 50, height: 50 }} />
          <Typography variant="body1" sx={{ marginTop: 1 }}>John Carter</Typography>
          <Typography variant="body2" color="gray">john@example.com</Typography>
        </Box>
        <MenuItem onClick={handleMenuClose}><ListItemIcon><AccountCircle sx={{ color: "white" }} /></ListItemIcon>View Profile</MenuItem>
        <MenuItem onClick={handleMenuClose}><ListItemIcon><Settings sx={{ color: "white" }} /></ListItemIcon>Account Settings</MenuItem>
        <MenuItem onClick={handleMenuClose}><ListItemIcon><Notifications sx={{ color: "white" }} /></ListItemIcon>Notifications</MenuItem>
        <MenuItem onClick={handleMenuClose}><ListItemIcon><Help sx={{ color: "white" }} /></ListItemIcon>Help Center</MenuItem>
        <MenuItem onClick={handleMenuClose}><ListItemIcon><Logout sx={{ color: "white" }} /></ListItemIcon>Logout</MenuItem>
      </Menu>

      {/* Dashboard Cards */}
      <Grid container spacing={2} sx={{ display: "flex", flexWrap: "wrap" }}>
  <Grid item xs={3}>
    <Card sx={{ backgroundColor: "white", border: "2px solid red", padding: 2 }}>
      <CardContent>
        <Typography variant="h5">Total Hotels</Typography>
        <Typography variant="h6">50</Typography>
      </CardContent>
    </Card>
  </Grid>

  <Grid item xs={3}>
    <Card sx={{ backgroundColor: "white", border: "2px solid red", padding: 2 }}>
      <CardContent>
        <Typography variant="h5">Total Airlines</Typography>
        <Typography variant="h6">20</Typography>
      </CardContent>
    </Card>
  </Grid>

  <Grid item xs={3}>
    <Card sx={{ backgroundColor: "white", border: "2px solid red", padding: 2 }}>
      <CardContent>
        <Typography variant="h5">Total Customers</Typography>
        <Typography variant="h6">200</Typography>
      </CardContent>
    </Card>
  </Grid>

  <Grid item xs={6}>
    <Card sx={{ backgroundColor: "white", border: "2px solid blue", padding: 2 }}>
      <CardContent>
        <Typography variant="h5">Manage Customers</Typography>
        <Typography variant="h6">Active: 180</Typography>
      </CardContent>
    </Card>
  </Grid>

  <Grid item xs={6}>
    <Card sx={{ backgroundColor: "white", border: "2px solid blue", padding: 2 }}>
      <CardContent>
        <Typography variant="h5">Manage Hotel Owners</Typography>
        <Typography variant="h6">Active: 50</Typography>
      </CardContent>
    </Card>
  </Grid>
</Grid>


      {/* User Distribution Chart */}
      <Box sx={{ marginTop: 5 }}>
        <Typography variant="h5">User Distribution</Typography>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" labelLine={false} outerRadius={100} fill="#8884d8" dataKey="value">
              {data.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
};

export default Dashboard;
