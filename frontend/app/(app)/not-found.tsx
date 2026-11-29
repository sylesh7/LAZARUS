import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty" style={{ marginTop: 48 }}>
      <title>Not found · LAZARUS</title>
      <h3>There is no page here.</h3>
      <p className="small">Check the address, or start from the live agent.</p>
      <Link className="btn primary" href="/">
        Go to Live
      </Link>
    </div>
  );
}
