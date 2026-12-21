import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { IoEyeOffOutline, IoEyeOutline, IoLogInOutline } from "react-icons/io5";
import "./Login.css";
import { useAuth } from "../hooks/useAuth.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { useLogin } from "../hooks/useLogin.js";
import { ROLE_LABELS } from "../utils/roles.js";

// Cuentas de ejemplo de data/seed.json (solo para la demostración y el vídeo).
// Las "admin" son personal del panel: al entrar ven "Panel" en el menú.
const DEMO_USERS = [
  { id: "ana", role: "customer", email: "ana@relatos.com", password: "1234" },
  { id: "luis", role: "customer", email: "luis@relatos.com", password: "abcd" },
  { id: "lucia", role: "admin", email: "admin@relatos.com", password: "admin123" },
  { id: "admin", role: "admin", email: "admin@relatosdepapel.com", password: "Admin2026!" },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { user } = useAuth();
  // Toda la lógica de entrar (carga, error genérico y bloqueo por intentos)
  // vive en el custom hook; aquí solo queda el formulario.
  const { submit, loading, error, setError } = useLogin();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  useDocumentTitle("Iniciar sesión");

  const from = location.state?.from;
  const destination = from ? `${from.pathname}${from.search ?? ""}` : "/profile";

  if (user) return <Navigate to={destination} replace />;

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = "Escribe tu correo electrónico.";
    else if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = "El correo no tiene un formato válido.";
    if (!password) nextErrors.password = "Escribe tu contraseña.";
    return nextErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length > 0) return;

    // Si entra, AuthProvider guarda la sesión y el <Navigate> de arriba
    // redirige solo a donde el usuario quería ir.
    await submit(email, password);
  };

  const fillDemoUser = (demoUser) => {
    setEmail(demoUser.email);
    setPassword(demoUser.password);
    setErrors({});
    setError("");
  };

  return (
    <main className="login">
      <div className="login__card">
        <Link to="/" className="login__brand">
          Relatos de Papel
        </Link>

        <h1 className="login__title">Iniciar sesión</h1>
        <p className="login__subtitle">
          {from ? "Inicia sesión para continuar con tu compra." : "Accede a tu perfil y a tus pedidos."}
        </p>

        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <div className="login__field">
            <label htmlFor="login-email">Correo electrónico</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              disabled={loading}
            />
            {errors.email && (
              <p id="login-email-error" className="login__field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="login__field">
            <label htmlFor="login-password">Contraseña</label>
            <div className="login__password">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "login-password-error" : undefined}
                disabled={loading}
              />
              <button
                type="button"
                className="login__toggle"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
              >
                {showPassword ? <IoEyeOffOutline aria-hidden="true" /> : <IoEyeOutline aria-hidden="true" />}
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" className="login__field-error">
                {errors.password}
              </p>
            )}
          </div>

          <p className="login__error" role="alert">
            {error}
          </p>

          <Link to="/forgot-password" className="login__forgot">
            ¿Has olvidado tu contraseña?
          </Link>

          <button type="submit" className="login__submit" disabled={loading}>
            {loading ? (
              "Entrando…"
            ) : (
              <>
                <IoLogInOutline aria-hidden="true" /> Entrar
              </>
            )}
          </button>
        </form>

        <section className="login__demo" aria-labelledby="login-demo-title">
          <h2 id="login-demo-title">Usuarios de prueba</h2>
          <div className="login__demo-list">
            {DEMO_USERS.map((demoUser) => (
              <button
                key={demoUser.id}
                type="button"
                className="login__demo-user"
                onClick={() => fillDemoUser(demoUser)}
                disabled={loading}
              >
                <strong>{ROLE_LABELS[demoUser.role]}</strong>
                <span>{demoUser.email}</span>
              </button>
            ))}
          </div>
        </section>

        <Link to="/home" className="login__back">
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}
