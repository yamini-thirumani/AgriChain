import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Toast from "../../components/Toast";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { registerUser } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";

const roles = [
  { key: "farmer", title: "Farmer", description: "I grow and sell crops" },
  { key: "retailer", title: "Retailer", description: "I buy crops to sell" },
  { key: "transporter", title: "Transporter", description: "I deliver shipments" },
  { key: "consumer", title: "Consumer", description: "I want to trace my food" },
];

const getRoleRedirect = (role) => {
  if (role === "farmer") return "/farmer/dashboard";
  if (role === "retailer") return "/retailer/dashboard";
  if (role === "transporter") return "/transporter/dashboard";
  if (role === "consumer") return "/trace/demo-qr-rice-001";
  return "/login";
};

function validateRegister(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required.";
  else if (form.name.trim().length < 2) errors.name = "Name must be at least 2 characters.";

  if (!form.email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";

  if (!form.password) errors.password = "Password is required.";
  else if (form.password.length < 6) errors.password = "Password must be at least 6 characters.";

  if (!form.role) errors.role = "Please select a role.";

  if (form.role === "farmer") {
    if (!form.district.trim()) errors.district = "District is required for farmers.";
    if (!form.state.trim()) errors.state = "State is required for farmers.";
  }

  if (form.role === "retailer") {
    if (!form.district.trim()) errors.district = "District is required for retailers.";
    if (!form.state.trim()) errors.state = "State is required for retailers.";
  }

  if (form.role === "transporter") {
    if (!form.vehicleDetails.trim()) errors.vehicleDetails = "Vehicle details are required.";
    if (!form.serviceRegion.trim()) errors.serviceRegion = "Service region is required.";
  }

  return errors;
}

export default function Register() {
  usePageTitle("Create Account");
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
    district: "",
    state: "",
    vehicleDetails: "",
    serviceRegion: "",
  });
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  if (isAuthenticated && user?.role) {
    return <Navigate to={getRoleRedirect(user.role)} replace />;
  }

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const buildPayload = () => {
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    };

    if (form.role === "farmer" || form.role === "retailer") {
      payload.location = {
        district: form.district.trim(),
        state: form.state.trim(),
      };
    }

    if (form.role === "transporter") {
      payload.vehicleDetails = form.vehicleDetails.trim();
      payload.serviceRegion = form.serviceRegion.trim();
    }

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateRegister(form);
    setFieldErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    try {
      const payload = buildPayload();
      const response = await registerUser(payload);
      login(response.data.token, response.data.user);
      navigate(getRoleRedirect(response.data.user.role), { replace: true });
    } catch (apiError) {
      showToast(apiError?.response?.data?.message || "Registration failed. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50 flex items-center justify-center px-4 py-8">
      {toast ? <Toast message={toast.message} type={toast.type} onClose={hideToast} /> : null}
      <div className="card max-w-md w-full">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-green-700">AgriChain</h1>
          <p className="text-gray-500 mt-2">Farm to fork, transparently</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <input
              className="input-field"
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
            {fieldErrors.name ? <p className="text-sm text-red-600 mt-1">{fieldErrors.name}</p> : null}
          </div>
          <div>
            <input
              className="input-field"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
            />
            {fieldErrors.email ? <p className="text-sm text-red-600 mt-1">{fieldErrors.email}</p> : null}
          </div>
          <div>
            <input
              className="input-field"
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
            />
            {fieldErrors.password ? <p className="text-sm text-red-600 mt-1">{fieldErrors.password}</p> : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {roles.map((role) => (
              <button
                key={role.key}
                type="button"
                onClick={() => setField("role", role.key)}
                className={`text-left rounded-lg border p-3 transition-colors ${
                  form.role === role.key ? "border-green-600 bg-green-50" : "border-gray-300"
                }`}
              >
                <p className="text-sm font-semibold text-gray-800">{role.title}</p>
                <p className="text-xs text-gray-500 mt-1">{role.description}</p>
              </button>
            ))}
          </div>
          {fieldErrors.role ? <p className="text-sm text-red-600">{fieldErrors.role}</p> : null}

          {(form.role === "farmer" || form.role === "retailer") && (
            <>
              <div>
                <input
                  className="input-field"
                  placeholder="District"
                  value={form.district}
                  onChange={(e) => setField("district", e.target.value)}
                />
                {fieldErrors.district ? <p className="text-sm text-red-600 mt-1">{fieldErrors.district}</p> : null}
              </div>
              <div>
                <input
                  className="input-field"
                  placeholder="State"
                  value={form.state}
                  onChange={(e) => setField("state", e.target.value)}
                />
                {fieldErrors.state ? <p className="text-sm text-red-600 mt-1">{fieldErrors.state}</p> : null}
              </div>
            </>
          )}

          {form.role === "transporter" && (
            <>
              <div>
                <input
                  className="input-field"
                  placeholder="Vehicle Details"
                  value={form.vehicleDetails}
                  onChange={(e) => setField("vehicleDetails", e.target.value)}
                />
                {fieldErrors.vehicleDetails ? (
                  <p className="text-sm text-red-600 mt-1">{fieldErrors.vehicleDetails}</p>
                ) : null}
              </div>
              <div>
                <input
                  className="input-field"
                  placeholder="Service Region"
                  value={form.serviceRegion}
                  onChange={(e) => setField("serviceRegion", e.target.value)}
                />
                {fieldErrors.serviceRegion ? (
                  <p className="text-sm text-red-600 mt-1">{fieldErrors.serviceRegion}</p>
                ) : null}
              </div>
            </>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-sm text-gray-600 text-center mt-5">
          Already have an account?{" "}
          <Link to="/login" className="text-green-700 font-medium hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
