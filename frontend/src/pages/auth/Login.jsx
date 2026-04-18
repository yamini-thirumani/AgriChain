import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Toast from "../../components/Toast";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { loginUser } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";

const getRoleRedirect = (role) => {
  if (role === "farmer") return "/farmer/dashboard";
  if (role === "retailer") return "/retailer/dashboard";
  if (role === "transporter") return "/transporter/dashboard";
  if (role === "consumer") return "/trace/demo-qr-rice-001";
  return "/login";
};

function validateLogin(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";
  if (!form.password) errors.password = "Password is required.";
  else if (form.password.length < 6) errors.password = "Password must be at least 6 characters.";
  return errors;
}

export default function Login() {
  usePageTitle("Sign In");
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const redirectPath = useMemo(() => getRoleRedirect(user?.role), [user?.role]);

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      navigate(redirectPath, { replace: true });
    }
  }, [isAuthenticated, user?.role, navigate, redirectPath]);

  if (isAuthenticated && user?.role) {
    return <Navigate to={redirectPath} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateLogin(form);
    setFieldErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    try {
      const response = await loginUser(form);
      login(response.data.token, response.data.user);
      navigate(getRoleRedirect(response.data.user.role), { replace: true });
    } catch (apiError) {
      showToast(apiError?.response?.data?.message || "Login failed. Please try again.", "error");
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
              type="email"
              name="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email ? <p className="text-sm text-red-600 mt-1">{fieldErrors.email}</p> : null}
          </div>
          <div>
            <input
              className="input-field"
              type="password"
              name="password"
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password ? <p className="text-sm text-red-600 mt-1">{fieldErrors.password}</p> : null}
          </div>

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-gray-600 text-center mt-5">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-green-700 font-medium hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
