import ApplicationForm from '../components/ApplicationForm';

function AddApplication({ initial, onSubmit, onCancel }) {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {initial ? 'Edit Application' : 'Add Application'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {initial ? 'Update the details of this job application.' : 'Track a new job application.'}
        </p>
      </div>
      <ApplicationForm
        key={initial?.id || 'new'}
        initial={initial}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </div>
  );
}

export default AddApplication;
