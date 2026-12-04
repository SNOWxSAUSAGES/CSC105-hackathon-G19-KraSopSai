import { Navigate } from "react-router-dom";
import { authService } from "../api/authService.js";

// The auth_token cookie is httpOnly, so page scripts cannot read it.
// Login state comes from the user object authService stores on login.
// If the cookie has expired, the first API call returns 401 and the
// axios interceptor clears that user and redirects to /auth.
const ProtectedRoute = ({ children }) => {
    if (!authService.isAuthenticated()) {
        return <Navigate to="/auth" replace />;
    }

    return children;
};

export default ProtectedRoute;
