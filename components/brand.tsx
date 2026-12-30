export function Brand({ light = false }: { light?: boolean }) {
  return (
    <a className={`brand${light ? " brand-light" : ""}`} href="/" aria-label="Listingrowth home">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span>listingrowth</span>
    </a>
  );
}
