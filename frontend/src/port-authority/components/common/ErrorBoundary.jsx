import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="m-6 rounded border border-critical bg-surface p-4">
        <h2 className="text-lg font-semibold">This view could not be displayed</h2>
        <p className="mt-1 text-muted">{this.state.error.message}</p>
        <div className="mt-3 flex gap-2">
          <button className="rounded border border-line px-3 py-1.5" onClick={() => window.location.reload()}>Reload</button>
          <button className="rounded border border-line px-3 py-1.5" onClick={() => window.location.assign('/')}>Restore sample data</button>
        </div>
      </div>
    );
  }
}
