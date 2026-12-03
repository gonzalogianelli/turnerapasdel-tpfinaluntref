import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { InputField, PasswordField, SubmitError } from '../components/Fields.jsx';
import { Icon } from '../components/Icon.jsx';
import { Alert, Card } from '../components/Ui.jsx';
import { errorMessage } from '../utils/errors.js';

export function ForgotPasswordPage() {
  const [paso, setPaso] = useState('email');
  const [form, setForm] = useState({ email: '', codigo: '', nuevaPassword: '' });
  const [envio, setEnvio] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [listo, setListo] = useState(false);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
  };

  const solicitarCodigo = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.email.trim()) {
      setError('Ingresá tu correo electrónico para continuar.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = await api.post('/api/auth/recuperar', { email: form.email.trim() });
      setEnvio(payload.data);
      setPaso('codigo');
    } catch (submitError) {
      setError(errorMessage(submitError, 'No se pudo solicitar el código.'));
    } finally {
      setSubmitting(false);
    }
  };

  const canjearCodigo = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.codigo.trim() || !form.nuevaPassword) {
      setError('Ingresá el código y la nueva contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = await api.post('/api/auth/restablecer', {
        email: form.email.trim(),
        codigo: form.codigo.trim(),
        nuevaPassword: form.nuevaPassword,
      });
      setEnvio(payload.data);
      setListo(true);
    } catch (submitError) {
      setError(errorMessage(submitError, 'No se pudo actualizar la contraseña.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <div className="auth-panel">
        <div className="auth-form">
          <div className="auth-brand">
            <span className="auth-brand__mark">
              <BrandLogo className="brand-logo--auth" />
            </span>
            <span className="auth-brand__name">4to set padel</span>
          </div>

          <div className="login-heading">
            <div className="login-heading__eyebrow">Recuperación</div>
            <h1>{listo ? 'Contraseña actualizada' : 'Restablecer contraseña'}</h1>
            <p>
              {listo
                ? 'Ya podés ingresar con tu nueva contraseña.'
                : 'Te enviamos un código por correo para confirmar que sos vos.'}
            </p>
          </div>

          {listo ? (
            <div className="stack">
              <Alert variant="info" title="Listo">
                {envio?.mensaje || 'Tu contraseña se actualizó correctamente.'}
              </Alert>
              <Link to="/login" className="button button--accent button--wide">
                Volver al inicio de sesión
              </Link>
            </div>
          ) : paso === 'email' ? (
            <form className="stack" onSubmit={solicitarCodigo} noValidate>
              <SubmitError error={error} title="No se pudo continuar" />
              <InputField
                label="Correo electrónico"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                value={form.email}
                onChange={update}
                hint="Usá el correo con el que te registraste."
              />
              <button type="submit" className="button button--accent button--wide" disabled={submitting}>
                {submitting ? 'Enviando…' : 'Enviar código'}
              </button>
            </form>
          ) : (
            <form className="stack" onSubmit={canjearCodigo} noValidate>
              <SubmitError error={error} title="No se pudo actualizar" />
              {envio?.codigoEnviado === false && (
                <Alert variant="warning" title="Correo no entregado">
                  No pudimos enviarte el código. Verificá tu correo o solicitá uno nuevo más adelante.
                </Alert>
              )}
              <InputField
                label="Código recibido"
                name="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6 dígitos"
                value={form.codigo}
                onChange={update}
                hint="El código vence a los 10 minutos."
              />
              <PasswordField
                label="Nueva contraseña"
                name="nuevaPassword"
                autoComplete="new-password"
                placeholder="Al menos 8 caracteres"
                value={form.nuevaPassword}
                onChange={update}
              />
              <button type="submit" className="button button--accent button--wide" disabled={submitting}>
                {submitting ? 'Guardando…' : 'Guardar nueva contraseña'}
              </button>
              <button
                type="button"
                className="button button--ghost button--wide"
                onClick={() => {
                  setPaso('email');
                  setError('');
                }}
              >
                Usar otro correo
              </button>
            </form>
          )}

          <p className="text-small text-muted" style={{ marginTop: 18, textAlign: 'center' }}>
            <Link to="/login">Volver al inicio de sesión</Link>
          </p>
        </div>
      </div>

      <aside className="auth-aside">
        <div className="auth-aside__top">
          <BrandLogo className="brand-logo--aside" />
          <div className="auth-aside__eyebrow">Cuenta protegida</div>
          <h2>Sin atajos peligrosos.</h2>
          <p>El código es temporario, de un solo uso y se envía por el correo de tu cuenta.</p>
        </div>

        <div className="stack" style={{ position: 'relative', zIndex: 1 }}>
          <Card className="card--elevated">
            <div className="step-card">
              <span className="step-card__number">1</span>
              <div>
                <h3>Ingresá tu correo</h3>
                <p>La respuesta es genérica y no revela si la cuenta existe.</p>
              </div>
            </div>
          </Card>
          <Card className="card--elevated">
            <div className="step-card">
              <span className="step-card__number">2</span>
              <div>
                <h3>Copiá el código</h3>
                <p>Vence a los 10 minutos y se inutiliza después de usarlo.</p>
              </div>
            </div>
          </Card>
          <Card className="card--elevated">
            <div className="step-card">
              <span className="step-card__number">3</span>
              <div>
                <h3>Elegí una contraseña nueva</h3>
                <p>Después volvé al login con la contraseña actualizada.</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="auth-aside__bottom">
          <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon name="lock" size={16} /> Código de un solo uso
          </p>
        </div>
      </aside>
    </div>
  );
}
