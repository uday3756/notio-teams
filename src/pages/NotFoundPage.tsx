import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#fbf9f6] px-6 text-center">
      <div>
        <p className="font-serif text-6xl font-semibold text-[#1f5f52]">404</p>
        <h1 className="mt-4 font-serif text-2xl font-semibold">Nothing at this address</h1>
        <p className="mt-2 text-sm text-[#6b655c]">
          Storefronts live at <code className="font-mono">/s/&lt;owner-slug&gt;</code>.
        </p>
        <Link to="/" className="mt-6 inline-block rounded-lg bg-[#1f5f52] px-4 py-2 text-sm font-semibold text-[#fdfcf9]">
          All sites
        </Link>
      </div>
    </div>
  );
}
