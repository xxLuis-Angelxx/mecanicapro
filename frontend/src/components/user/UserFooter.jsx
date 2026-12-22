import { Link } from 'react-router-dom';
import { Wrench, MapPin, Phone, Clock } from 'lucide-react';

export default function UserFooter() {
  return (
    <footer className="user-footer">
      <div className="page-container footer-main">
        <div className="footer-about"><Link className="user-brand footer-brand" to="/"><span className="user-brand-mark"><Wrench size={20} /></span><span>Mecánica<span>Pro</span><small>SERVICIO AUTOMOTRIZ</small></span></Link><p>Tu vehículo en buenas manos. Atención transparente, diagnósticos claros y servicio confiable.</p></div>
        <div className="footer-col"><h4>Explora</h4><Link to="/">Inicio</Link><Link to="/servicios">Nuestros servicios</Link><Link to="/solicitar-cotizacion">Solicitar cotización</Link><Link to="/mis-cotizaciones">Mis cotizaciones</Link></div>
        <div className="footer-col footer-contact"><h4>Información</h4><p><MapPin size={16} /> Atención en taller mecánico</p><p><Phone size={16} /> (01) 555-0100</p><p><Clock size={16} /> Lun–Sáb · 8:00 a. m. – 6:00 p. m.</p></div>
      </div>
      <div className="footer-bottom"><div className="page-container"><span>© {new Date().getFullYear()} MecánicaPro. Proyecto de demostración.</span><Link to="/admin/dashboard">Acceso de administrador</Link></div></div>
    </footer>
  );
}
