import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import TraceTimeline from "./pages/consumer/TraceTimeline";
import FarmerDashboard from "./pages/farmer/Dashboard";
import AddCrop from "./pages/farmer/AddCrop";
import MyCrops from "./pages/farmer/MyCrops";
import IncomingOrders from "./pages/farmer/IncomingOrders";
import RetailerDashboard from "./pages/retailer/Dashboard";
import Marketplace from "./pages/retailer/Marketplace";
import RetailerOrders from "./pages/retailer/MyOrders";
import TrackShipment from "./pages/retailer/TrackShipment";
import TransporterDashboard from "./pages/transporter/Dashboard";
import AvailableJobs from "./pages/transporter/AvailableJobs";
import ActiveDelivery from "./pages/transporter/ActiveDelivery";
import FarmerLayout from "./pages/farmer/FarmerLayout";
import RetailerLayout from "./pages/retailer/RetailerLayout";
import TransporterLayout from "./pages/transporter/TransporterLayout";
import NotFound from "./pages/NotFound";
import Unauthorized from "./pages/Unauthorized";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/trace/:qrId" element={<TraceTimeline />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={["farmer"]} />}>
          <Route element={<FarmerLayout />}>
            <Route path="/farmer/dashboard" element={<FarmerDashboard />} />
            <Route path="/farmer/add-crop" element={<AddCrop />} />
            <Route path="/farmer/my-crops" element={<MyCrops />} />
            <Route path="/farmer/orders" element={<IncomingOrders />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={["retailer"]} />}>
          <Route element={<RetailerLayout />}>
            <Route path="/retailer/dashboard" element={<RetailerDashboard />} />
            <Route path="/retailer/marketplace" element={<Marketplace />} />
            <Route path="/retailer/orders" element={<RetailerOrders />} />
            <Route path="/retailer/track/:shipmentId" element={<TrackShipment />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={["transporter"]} />}>
          <Route element={<TransporterLayout />}>
            <Route path="/transporter/dashboard" element={<TransporterDashboard />} />
            <Route path="/transporter/jobs" element={<AvailableJobs />} />
            <Route path="/transporter/delivery/:shipmentId" element={<ActiveDelivery />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;

