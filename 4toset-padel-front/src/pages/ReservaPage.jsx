import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, queryString } from '../api/client.js';
import { CATEGORIES, RESERVA_STATES, TURNO_STATES, labelFor } from '../api/catalogs.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useResource } from '../hooks/useResource.js';
import { formatDate, formatDateTime } from '../utils/format.js';
import { errorMessage } from '../utils/errors.js';
import { HORARIOS_TURNO, fechaLocalHoy, horaDelTurno, rangoEtiqueta, turnoYaPaso } from '../utils/schedule.js';
import { guardarSeleccion, leerSeleccion } from '../utils/seleccion.js';
import { Alert, Card, EmptyState, LoadingState, Modal, PageHeader, StatusBadge } from '../components/Ui.jsx';
import { InputField, SubmitError } from '../components/Fields.jsx';
import { Icon } from '../components/Icon.jsx';

const turnoEn = (lista, canchaId, hora) =>
  lista.find((turno) => turno.canchaId === canchaId && horaDelTurno(turno.fechaHoraInicio) === hora);

export function ReservaPage() {
  const { status, user, isAdmin } = useAuth();
  const { avisos, count: avisosPendientes, refresh: refrescarAvisos } = useNotifications();
  const toast = useToast();
  const navigate = useNavigate();
  const [fecha, setFecha] = useState(() => leerSeleccion()?.fecha || fechaLocalHoy());
  const [canchaId, setCanchaId] = useState('');
  const [seleccion, setSeleccion] = useState(() => leerSeleccion());
  const [cupos, setCupos] = useState(2);
  const [categoria, setCategoria] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [marcados, setMarcados] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const temporizador = setInterval(() => setAhora(Date.now()), 60000);
    return () => clearInterval(temporizador);
  }, []);

  const { data, loading, error, reload } = useResource(
    async () => {
      const params = { fecha, limit: 100, ...(canchaId ? { canchaId } : {}) };
      const [libresPayload, canchasPayload, turnosAdminPayload, reservasPayload] = await Promise.all([
        api.get(`/api/turnos/disponibles${queryString(params)}`),
        status === 'authenticated'
          ? api.get('/api/canchas' + queryString({ limit: 100 }))
          : Promise.resolve(null),
        isAdmin ? api.get(`/api/turnos${queryString(params)}`) : Promise.resolve(null),
        status === 'authenticated' && !isAdmin
          ? api.get('/api/reservas' + queryString({ limit: 10 }))
          : Promise.resolve(null),
      ]);

      const libres = libresPayload.data || [];
      const canchas = canchasPayload?.data
        || Object.values(
          libres.reduce((agrupado, turno) => {
            const cancha = turno.Cancha || { id: turno.canchaId, nombre: `Cancha #${turno.canchaId}` };
            agrupado[cancha.id] = cancha;
            return agrupado;
          }, {}),
        );

      return {
        libres,
        turnosAdmin: turnosAdminPayload?.data || [],
        canchas,
        reservas: reservasPayload?.data || [],
      };
    },
    [fecha, canchaId, isAdmin, status],
  );

  const hoy = fechaLocalHoy();
  const libres = data?.libres || [];
  const turnosAdmin = (data?.turnosAdmin || []).filter(
    (turno) => !turnoYaPaso(turno.fechaHoraInicio, fecha, new Date(ahora)),
  );
  const canchas = (data?.canchas || []).filter((cancha) => !canchaId || cancha.id === Number(canchaId));
  const turnosVisibles = isAdmin
    ? turnosAdmin
    : libres
      .filter((turno) => !turnoYaPaso(turno.fechaHoraInicio, fecha, new Date(ahora)))
      .filter((turno) => turno.id !== seleccion?.turnoId);
  const reservas = data?.reservas || [];
  const partidosAbiertos = libres.filter(
    (turno) => turno.partidoId
      && turno.lugaresFaltantes > 0
      && !turnoYaPaso(turno.fechaHoraInicio, fecha, new Date(ahora)),
  );
  const esVisitante = status !== 'authenticated';

  const conCuposAbiertos = (turno) => Boolean(turno?.partidoId && turno.lugaresFaltantes > 0);

  useEffect(() => {
    if (!data || !seleccion?.turnoId) return;
    const sigueLibre = libres.some(
      (turno) => turno.id === seleccion.turnoId
        && !turnoYaPaso(turno.fechaHoraInicio, fecha, new Date(ahora)),
    );
    if (!sigueLibre) {
      setSeleccion(null);
      guardarSeleccion(null);
    }
  }, [data, fecha, ahora, seleccion?.turnoId, libres]);

  const refrescarPanel = async () => {
    await Promise.all([reload(), refrescarAvisos()]);
  };

  const cambiarFecha = (valor) => {
    if (!valor) return;
    setFecha(valor);
    setSeleccion(null);
    setMarcados([]);
    guardarSeleccion(null);
  };

  const elegir = (turno, cancha) => {
    const nuevaSeleccion = {
      fecha,
      canchaId: cancha.id,
      canchaNombre: cancha.nombre,
      hora: horaDelTurno(turno.fechaHoraInicio),
      turnoId: turno.id,
    };
    setSeleccion(nuevaSeleccion);
    guardarSeleccion(nuevaSeleccion);
  };

  const irALogin = (nuevaSeleccion = seleccion) => {
    guardarSeleccion(nuevaSeleccion);
    navigate('/login');
  };

  const confirmar = () => {
    if (!seleccion?.turnoId) {
      setFormError('Elegí un horario libre antes de continuar.');
      return;
    }
    if (esVisitante) {
      irALogin();
      return;
    }
    setFormError('');
    setCategoria(user?.categoria || '');
    setCupos(2);
    setConfirmOpen(true);
  };

  const sumarme = async (turno, cancha) => {
    const nuevaSeleccion = {
      fecha,
      canchaId: cancha.id,
      canchaNombre: cancha.nombre,
      hora: horaDelTurno(turno.fechaHoraInicio),
      turnoId: turno.id,
    };
    elegir(turno, cancha);
    if (esVisitante) {
      irALogin(nuevaSeleccion);
      return;
    }

    setSaving(true);
    try {
      await api.post(`/api/partidos/${turno.partidoId}/inscripciones`);
      toast.success('Te sumaste al partido. La grilla ya muestra los cupos actualizados.');
      setSeleccion(null);
      guardarSeleccion(null);
      await refrescarPanel();
    } catch (inscripcionError) {
      toast.error(errorMessage(inscripcionError, 'No se pudo sumarte al partido.'));
    } finally {
      setSaving(false);
    }
  };

  const enviarReserva = async (event) => {
    event.preventDefault();
    setFormError('');

    const cuposValor = Number(cupos);
    if (!Number.isInteger(cuposValor) || cuposValor < 1 || cuposValor > 4) {
      setFormError('Elegí entre 1 y 4 jugadores.');
      return;
    }
    if (!CATEGORIES.some((opcion) => opcion.value === categoria)) {
      setFormError('Elegí la categoría del partido.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/api/reservas', {
        turnoId: seleccion.turnoId,
        cuposOcupados: cuposValor,
        categoria,
      });
      toast.success(
        cuposValor === 4
          ? 'Reserva registrada y turno cerrado. El administrador ya recibió el aviso.'
          : 'Reserva registrada con cupos abiertos. El administrador ya recibió el aviso.',
      );
      setConfirmOpen(false);
      setSeleccion(null);
      guardarSeleccion(null);
      await refrescarPanel();
    } catch (submitError) {
      setFormError(errorMessage(submitError, 'No se pudo registrar la reserva.'));
    } finally {
      setSaving(false);
    }
  };

  const alternarMarcado = (id) => {
    setMarcados((actuales) => (actuales.includes(id) ? actuales.filter((valor) => valor !== id) : [...actuales, id]));
  };

  const cambiarBloqueo = async (estadoNuevo) => {
    const estadoActual = estadoNuevo === 'bloqueado' ? 'disponible' : 'bloqueado';
    const candidatos = turnosAdmin.filter((turno) => marcados.includes(turno.id) && turno.estado === estadoActual);
    if (!candidatos.length) {
      toast.info(`No hay turnos ${estadoActual === 'disponible' ? 'libres' : 'bloqueados'} seleccionados.`);
      return;
    }

    setSaving(true);
    try {
      for (const turno of candidatos) {
        await api.patch(`/api/turnos/${turno.id}`, { estado: estadoNuevo });
      }
      toast.success(
        estadoNuevo === 'bloqueado'
          ? `${candidatos.length} turno(s) bloqueado(s) para torneos o eventos.`
          : `${candidatos.length} turno(s) liberado(s).`,
      );
      setMarcados([]);
      await refrescarPanel();
    } catch (bloqueoError) {
      toast.error(errorMessage(bloqueoError, 'No se pudo actualizar el bloqueo.'));
    } finally {
      setSaving(false);
    }
  };

  const cancelarReserva = async (reserva) => {
    setSaving(true);
    try {
      await api.patch(`/api/reservas/${reserva.id}/cancelar`);
      toast.success('Solicitud cancelada. El turno volvió a estar libre.');
      await refrescarPanel();
    } catch (cancelError) {
      toast.error(errorMessage(cancelError, 'No se pudo cancelar la solicitud.'));
    } finally {
      setSaving(false);
    }
  };

  const decidirReserva = async (aviso, decision) => {
    setSaving(true);
    try {
      await api.patch(`/api/reservas/${aviso.id}/${decision}`);
      toast.success(decision === 'confirmar'
        ? `Reserva #${aviso.id} confirmada. El aviso quedó en el panel de administración.`
        : `Reserva #${aviso.id} rechazada. El turno volvió a estar libre.`);
      await refrescarPanel();
    } catch (decisionError) {
      toast.error(errorMessage(decisionError, 'No se pudo actualizar la solicitud.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Reserva"
        title="Reservá tu cancha"
        description="Elegí el día, un horario libre y la cancha. Los turnos duran 90 minutos y se muestran por cancha."
      />

      {esVisitante && (
        <Alert variant="info" title="Podés mirar la disponibilidad sin ingresar">
          Para confirmar la reserva necesitás iniciar sesión o crear una cuenta. Tu elección se conserva.
        </Alert>
      )}

      {partidosAbiertos.length > 0 && (
        <Alert variant="success" title={`${partidosAbiertos.length} partido(s) con cupos abiertos`}>
          <div className="partidos-aviso">
            {partidosAbiertos.slice(0, 3).map((turno) => (
              <div key={turno.id}>
                <strong>{formatDateTime(turno.fechaHoraInicio)}</strong>
                {' · '}{labelFor(CATEGORIES, turno.categoria)} · faltan {turno.lugaresFaltantes} jugadores
              </div>
            ))}
            <span>
              {esVisitante
                ? 'Ingresá desde una celda para sumarte; tu elección se conserva.'
                : 'Buscá la celda marcada en verde y tocá “Sumarme”.'}
            </span>
          </div>
        </Alert>
      )}

      <Card className="reserva-filtros">
        <div className="filter-bar">
          <InputField label="Fecha" name="fecha" type="date" value={fecha} onChange={(event) => cambiarFecha(event.target.value)} />
          <InputField
            label="Cancha"
            name="canchaId"
            as="select"
            placeholder="Todas"
            options={canchas.map((cancha) => ({ value: cancha.id, label: cancha.nombre }))}
            value={canchaId}
            onChange={(event) => setCanchaId(event.target.value)}
          />
          <button type="button" className="button button--outline" onClick={reload}>
            <Icon name="refresh" size={16} /> Actualizar
          </button>
          {fecha !== hoy && (
            <button type="button" className="button button--ghost" onClick={() => cambiarFecha(hoy)}>Hoy</button>
          )}
        </div>
        <div className="reserva-dias">
          {Array.from({ length: 7 }, (_, indice) => {
            const dia = new Date();
            dia.setDate(dia.getDate() + indice);
            const valor = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`;
            const etiqueta = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric' }).format(dia);
            return (
              <button
                key={valor}
                type="button"
                className={`chip ${fecha === valor ? 'chip--active' : ''}`}
                onClick={() => cambiarFecha(valor)}
              >
                {indice === 0 ? 'Hoy' : etiqueta}
              </button>
            );
          })}
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Cargando horarios libres…" />
      ) : error ? (
        <Alert variant="error" title="No se pudieron cargar los horarios">{error}</Alert>
      ) : (
        <>
          <div className="reserva-grilla">
            {canchas.length === 0 ? (
              <Card><EmptyState title="Sin canchas para esta fecha" description="Probá con otra fecha o cargá una cancha desde la administración." icon="court" /></Card>
            ) : (
              canchas.map((cancha) => (
                <Card key={cancha.id} className="court-schedule" title={cancha.nombre} subtitle="Turnos libres de 90 minutos" padded={false}>
                  <div className="court-schedule__body">
                  <div className="slot-grid">
                    {HORARIOS_TURNO.map((hora) => {
                      const turno = turnoEn(turnosVisibles, cancha.id, hora);
                      const seleccionado = seleccion?.turnoId === turno?.id;
                      const bloqueable = isAdmin && turno && ['disponible', 'bloqueado'].includes(turno.estado);

                      if (!turno) {
                        return <div key={hora} className="slot-grid__cell slot-grid__cell--empty" aria-label="Sin turno">·</div>;
                      }

                      if (isAdmin) {
                        return (
                          <label
                            key={turno.id}
                            className={`slot-grid__cell slot-grid__cell--admin slot-grid__cell--${turno.estado}`}
                          >
                            {bloqueable && (
                              <input
                                type="checkbox"
                                checked={marcados.includes(turno.id)}
                                onChange={() => alternarMarcado(turno.id)}
                              />
                            )}
                            <span>{rangoEtiqueta(hora)}</span>
                            <small>
                              {labelFor(TURNO_STATES, turno.estado)}
                              {conCuposAbiertos(turno) && ` · faltan ${turno.lugaresFaltantes}`}
                            </small>
                          </label>
                        );
                      }

                      const abiertos = conCuposAbiertos(turno);

                      return (
                        <div
                          key={turno.id}
                          className={`slot-grid__cell slot-grid__cell--free ${abiertos ? 'slot-grid__cell--cupos' : ''} ${seleccionado ? 'slot-grid__cell--selected' : ''}`}
                        >
                          <button
                            type="button"
                            className="slot-grid__cell__main"
                            onClick={() => elegir(turno, cancha)}
                            aria-pressed={seleccionado}
                          >
                            <span>{rangoEtiqueta(hora)}</span>
                            <small>
                              {abiertos
                                ? `${labelFor(CATEGORIES, turno.categoria)} · faltan ${turno.lugaresFaltantes}`
                                : seleccionado ? 'Seleccionado' : 'Libre'}
                            </small>
                          </button>
                          {abiertos && (
                            <button
                              type="button"
                              className="slot-grid__cell__join"
                              disabled={saving}
                              onClick={() => sumarme(turno, cancha)}
                            >
                              Sumarme
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  </div>
                </Card>
              ))
            )}
          </div>

          {isAdmin && (
            <Card className="reserva-admin" title="Bloqueo de turnos" subtitle="Marcá uno o varios horarios por cancha (por ejemplo, torneos o eventos).">
              <div className="row">
                <span className="text-small text-muted">{marcados.length} seleccionado(s)</span>
                <button type="button" className="button button--danger-outline button--sm" disabled={saving} onClick={() => cambiarBloqueo('bloqueado')}>Bloquear seleccionados</button>
                <button type="button" className="button button--outline button--sm" disabled={saving} onClick={() => cambiarBloqueo('disponible')}>Liberar seleccionados</button>
              </div>
              <Alert variant="warning" title="Aviso para los jugadores">
                Los turnos bloqueados no aparecen como libres en la grilla de los jugadores.
              </Alert>
            </Card>
          )}

          {!isAdmin && seleccion && (
            <div className="reserva-confirm">
              <div>
                <strong>{seleccion.canchaNombre || `Cancha #${seleccion.canchaId}`}</strong>
                <div className="text-small text-muted">
                  {formatDate(`${seleccion.fecha}T12:00:00`)} · {rangoEtiqueta(seleccion.hora)}
                </div>
              </div>
              <button type="button" className="button button--accent" onClick={confirmar}>
                {esVisitante ? 'Ingresar y confirmar' : 'Confirmar reserva'}
              </button>
            </div>
          )}

          {isAdmin && (
            <Card
              title="Avisos de reservas"
              subtitle={`${avisosPendientes} pendiente(s). Cada reserva informa cancha, fecha/horario y quién la realizó.`}
            >
              {avisos.length ? (
                <div className="stack stack--tight">
                  {avisos.map((aviso) => (
                    <div key={aviso.id} className="account-card">
                      <div className="account-card__meta">
                        <strong>{aviso.mensaje}</strong>
                        <span>
                          {formatDateTime(aviso.fechaHora)} · {aviso.solicitante?.email || 'sin email'}
                        </span>
                      </div>
                      <StatusBadge value={aviso.estado} catalog={RESERVA_STATES} />
                      {aviso.estado === 'pendiente' && (
                        <div className="row">
                          <button
                            type="button"
                            className="button button--accent button--sm"
                            disabled={saving}
                            onClick={() => decidirReserva(aviso, 'confirmar')}
                          >
                            Aprobar
                          </button>
                          <button
                            type="button"
                            className="button button--danger-outline button--sm"
                            disabled={saving}
                            onClick={() => decidirReserva(aviso, 'rechazar')}
                          >
                            Rechazar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-small text-muted">Todavía no hay reservas registradas.</p>
              )}
            </Card>
          )}

          {status === 'authenticated' && !isAdmin && (
            <Card title="Mis reservas" subtitle="Seguimiento de tus solicitudes en un solo lugar.">
              {reservas.length ? (
                <div className="stack stack--tight">
                  {reservas.map((reserva) => (
                    <div key={reserva.id} className="account-card">
                      <div className="account-card__meta">
                        <strong>#{reserva.id} · {reserva.Turno?.Cancha?.nombre || `Cancha #${reserva.Turno?.canchaId}`}</strong>
                        <span>{formatDateTime(reserva.Turno?.fechaHoraInicio)} · {reserva.lugaresOcupados ?? reserva.cuposOcupados}/4 jugadores</span>
                      </div>
                      <StatusBadge value={reserva.estado} catalog={RESERVA_STATES} />
                      {reserva.estado === 'pendiente' && (
                        <button type="button" className="button button--danger-outline button--sm" disabled={saving} onClick={() => cancelarReserva(reserva)}>Cancelar</button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-small text-muted">
                  No tenés reservas todavía. {user?.nombre ? `Cuando elijas un horario, ${user.nombre.split(' ')[0]}, aparecerá acá.` : ''}
                </p>
              )}
            </Card>
          )}
        </>
      )}

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirmar reserva"
        subtitle={seleccion ? `${seleccion.canchaNombre} · ${rangoEtiqueta(seleccion.hora)}` : ''}
      >
        <form className="stack" onSubmit={enviarReserva} noValidate>
          <SubmitError error={formError} title="No se pudo confirmar" />
          <InputField
            label="Cupos que necesitás"
            name="cupos"
            as="select"
            options={[1, 2, 3, 4].map((valor) => ({ value: valor, label: `${valor} ${valor === 1 ? 'jugador' : 'jugadores'}` }))}
            value={cupos}
            onChange={(event) => setCupos(event.target.value)}
            required
          />
          <InputField
            label="Categoría del partido"
            name="categoria"
            as="select"
            placeholder="Elegí una categoría"
            options={CATEGORIES}
            value={categoria}
            onChange={(event) => setCategoria(event.target.value)}
            hint="Los inscriptos pueden tener hasta una categoría de diferencia."
            required
          />
          <div className="form-actions">
            <button type="button" className="button button--outline" onClick={() => setConfirmOpen(false)}>Volver</button>
            <button type="submit" className="button button--accent" disabled={saving}>{saving ? 'Confirmando…' : 'Confirmar reserva'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
