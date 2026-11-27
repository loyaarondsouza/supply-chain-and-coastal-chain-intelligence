export default function Modal({ title, onClose, children }) {
  return <div className="fixed inset-0 bg-black/50 grid place-items-center p-4 z-[1000]" role="dialog" aria-label={title}>
    <div className="card w-full max-w-lg space-y-3"><div className="flex justify-between"><h2 className="font-semibold">{title}</h2><button className="btn-ghost" onClick={onClose}>Close</button></div>{children}</div></div>
}
