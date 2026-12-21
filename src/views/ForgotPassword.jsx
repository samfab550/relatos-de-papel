// Recuperar la contraseña (HU-02 · RF-03).
//
// La respuesta es SIEMPRE la misma, exista o no la cuenta: si cambiara,
// cualquiera podría averiguar qué correos están registrados. La solicitud se
// envía al servidor (/api/recuperar); el correo de verdad llegará con SMTP.

import { useState } from "react";
import { Link } from "react-router";
import { IoMailOutline } from "react-icons/io5";
import "./ForgotPassword.css";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { api } from "../api/client.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  useDocumentTitle("Recuperar contraseña");

  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmed = email.trim();
    if (!trimmed) {
      setFieldError("Escribe tu correo electrónico.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setFieldError("El correo no tiene un formato válido.");
      return;
    }

    setFieldError("");
    setSending(true);
    // La respuesta es la misma aunque falle: no revela si la cuenta existe.
    api("/recuperar", { method: "POST", body: { correo: trimmed } })
      .catch(() => {})
      .finally(() => {
        setSending(false);
        setSentTo(trimmed);
      });
  };

  return (
    <main className="forgot">
      <div className="forgot__card">
        <Link to="/" className="forgot__brand">
          Relatos de Papel
        </Link>

        <h1 className="forgot__title">Recuperar contraseña</h1>

        {sentTo ? (
          <>
            <p className="forgot__notice" role="status">
              Si <strong>{sentTo}</strong> corresponde a una cuenta, recibirás un enlace para
              cambiar tu contraseña. El enlace caduca en 30 minutos.
            </p>
            <p className="forgot__hint">
              Revisa también la carpeta de correo no deseado. Si no te llega, vuelve a intentarlo
              dentro de unos minutos.
            </p>
            <button
              type="button"
              className="forgot__secondary"
              onClick={() => {
                setSentTo("");
                setEmail("");
              }}
            >
              Probar con otro correo
            </button>
          </>
        ) : (
          <>
            <p className="forgot__subtitle">
              Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña
              nueva.
            </p>

            <form className="forgot__form" onSubmit={handleSubmit} noValidate>
              <div className="forgot__field">
                <label htmlFor="forgot-email">Correo electrónico</label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? "forgot-email-error" : undefined}
                  disabled={sending}
                />
                {fieldError && (
                  <p id="forgot-email-error" className="forgot__field-error" role="alert">
                    {fieldError}
                  </p>
                )}
              </div>

              <button type="submit" className="forgot__submit" disabled={sending}>
                {sending ? (
                  "Enviando…"
                ) : (
                  <>
                    <IoMailOutline aria-hidden="true" /> Enviar enlace
                  </>
                )}
              </button>
            </form>
          </>
        )}

        <Link to="/login" className="forgot__back">
          Volver a iniciar sesión
        </Link>
      </div>
    </main>
  );
}
