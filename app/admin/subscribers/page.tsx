import { requireAdmin } from "../../../lib/queue/auth";
import { queueRequest } from "../../../lib/queue/store";
import { modulesReady } from "../../../lib/modules";
import { SetupNeeded } from "../SetupNeeded";
import { stopSubscription } from "./actions";
export const metadata = { title: "Email subscribers" };
export default async function Subscribers() {
  await requireAdmin();
  if (!(await modulesReady()))
    return (
      <main className="page-width admin-page">
        <SetupNeeded />
      </main>
    );
  const rows = await queueRequest<
    {
      id: string;
      email: string;
      status: string;
      frequency: string;
      confirmed_at: string | null;
    }[]
  >("joke_subscribers?order=created_at.desc&limit=200");
  return (
    <main className="page-width admin-page">
      <h1>Email subscribers</h1>
      <p>
        Only confirmed active subscribers can receive newsletters. You cannot
        activate subscribers without their confirmation.
      </p>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Email</th>
            <th>State</th>
            <th>Frequency</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td>{s.email}</td>
              <td>{s.status}</td>
              <td>{s.frequency}</td>
              <td>
                <form action={stopSubscription}>
                  <input type="hidden" name="id" value={s.id} />
                  <button>Unsubscribe</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
