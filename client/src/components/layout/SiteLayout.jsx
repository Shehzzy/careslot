import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, CalendarCheck, LogOut, LayoutDashboard, Stethoscope, UserRound } from 'lucide-react';
import Logo from '../Logo';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function SiteLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const link = ({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;
  const dash = user?.role === 'admin' ? '/admin' : user?.role === 'doctor' ? '/doctor' : null;

  const links = (
    <>
      <NavLink to="/doctors" className={link}><Stethoscope className="size-4" /> Find a doctor</NavLink>
      {user?.role === 'patient' && <NavLink to="/appointments" className={link}><CalendarCheck className="size-4" /> My appointments</NavLink>}
      {dash && <NavLink to={dash} className={link}><LayoutDashboard className="size-4" /> Dashboard</NavLink>}
      {user && <NavLink to="/account" className={link}><UserRound className="size-4" /> Account</NavLink>}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="CareSlot home"><Logo /></Link>
          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">{links}</nav>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            {user ? (
              <button type="button" onClick={logout} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                <LogOut className="size-4" /> Sign out
              </button>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">Sign in</Button>
                <Button to="/doctors" size="sm">Book appointment</Button>
              </>
            )}
          </div>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open} className="ml-auto grid size-10 place-items-center rounded-lg hover:bg-slate-100 md:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {open && (
          <nav aria-label="Mobile" className="space-y-1 border-t border-slate-100 px-4 py-3 md:hidden">
            {links}
            {user ? (
              <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600"><LogOut className="size-4" /> Sign out</button>
            ) : (
              <Button to="/login" className="mt-2 w-full">Sign in</Button>
            )}
          </nav>
        )}
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="mt-20 border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Logo />
          <p>For emergencies, call 1122 or go to the nearest emergency department.</p>
          <p>© {new Date().getFullYear()} CareSlot · MERN portfolio project</p>
        </div>
      </footer>
    </div>
  );
}
