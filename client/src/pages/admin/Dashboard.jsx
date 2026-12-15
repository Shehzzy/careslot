import { CalendarDays, CalendarClock, Stethoscope, Users, Wallet } from 'lucide-react';
import { AsyncBoundary } from '../../components/ui/States';
import { PageTitle, StatCard, Card, Badge } from '../../components/ui/Misc';
import { useFetch } from '../../hooks/useFetch';
import { api } from '../../lib/api';
import { money, formatDate, capitalize } from '../../lib/format';
import { STATUS_TONE } from '../../lib/status';

export default function Dashboard() {
  const state = useFetch(() => api.get('/appointments/stats/overview'), []);
  return (
    <>
      <PageTitle title="Clinic overview" subtitle="Appointments and capacity at a glance" />
      <AsyncBoundary state={state}>
        {(s) => {
          const max = Math.max(1, ...s.week.map((d) => d.count));
          return (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <StatCard icon={CalendarDays} label="Today" value={s.todayCount} />
                <StatCard icon={CalendarClock} label="Upcoming booked" value={s.upcoming} tone="blue" />
                <StatCard icon={Stethoscope} label="Active doctors" value={s.doctors} tone="violet" />
                <StatCard icon={Users} label="Patients" value={s.patients} tone="amber" />
                <StatCard icon={Wallet} label="Fees (completed visits)" value={money(s.revenue)} tone="green" />
              </div>
              <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
                <Card className="p-5">
                  <h2 className="font-semibold text-slate-900">Next 7 days</h2>
                  <div className="mt-6 flex h-56 items-end gap-3" role="img" aria-label={s.week.map((d) => `${formatDate(d.date)}: ${d.count}`).join(', ')}>
                    {s.week.map((d) => (
                      <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700">{d.count}</span>
                        <div className="w-full rounded-t-lg bg-brand-500" style={{ height: `${(d.count / max) * 170 + 4}px` }} />
                        <span className="text-xs text-slate-500">{formatDate(d.date, { weekday: 'short' })}</span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="p-5">
                  <h2 className="font-semibold text-slate-900">Busiest doctors (upcoming)</h2>
                  <ul className="mt-4 space-y-3">
                    {s.perDoctor.map((d) => (
                      <li key={d._id} className="flex items-center justify-between text-sm"><span><span className="font-medium">{d.name}</span> <span className="text-slate-500">· {d.specialty}</span></span><Badge tone="brand">{d.count}</Badge></li>
                    ))}
                    {s.perDoctor.length === 0 && <li className="text-sm text-slate-500">No upcoming bookings.</li>}
                  </ul>
                  <h2 className="mt-6 font-semibold text-slate-900">All-time by status</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {Object.entries(s.byStatus).map(([k, v]) => <Badge key={k} tone={STATUS_TONE[k]}>{capitalize(k)}: {v}</Badge>)}
                  </div>
                </Card>
              </div>
            </div>
          );
        }}
      </AsyncBoundary>
    </>
  );
}
