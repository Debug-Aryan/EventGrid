import { Link, useNavigate } from 'react-router-dom';
import EventForm from '../../components/admin/EventForm';
import { useToast } from '../../hooks/useToast';
import adminService from '../../services/adminService';

export default function AdminCreateEventPage() {
  const navigate = useNavigate();
  const { success: showSuccessToast } = useToast();

  const handleCreateEvent = async (payload) => {
    const createdEvent = await adminService.createEvent(payload);
    showSuccessToast(`Event "${createdEvent?.name || payload.name}" created successfully.`);

    if (createdEvent?.id) {
      navigate(`/admin/events/${encodeURIComponent(createdEvent.id)}`, { replace: true });
    } else {
      navigate('/admin/events', { replace: true });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
            Create New Event
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Add an event to EventGrid and publish it for ticket reservations.
          </p>
        </div>

        <Link to="/admin/events" className="eg-btn-secondary shrink-0">
          &larr; Back to Events
        </Link>
      </div>

      <section className="eg-card rounded-2xl p-6 sm:p-8">
        <EventForm
          mode="create"
          onSubmit={handleCreateEvent}
          onCancel={() => navigate('/admin/events')}
        />
      </section>
    </div>
  );
}
