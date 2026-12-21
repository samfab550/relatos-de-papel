import "./Footer.css";

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <p>© {YEAR} Relatos de Papel</p>
      <p>Proyecto académico · Desarrollo Web Full Stack · UNIR</p>
    </footer>
  );
}
