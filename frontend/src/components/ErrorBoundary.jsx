import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected UI error occurred.",
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-shell flex min-h-screen items-center justify-center p-6 text-[#1d1a1c]">
          <div className="surface-card w-full max-w-md space-y-4 rounded-3xl p-7 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-[#ff4d5e]/30 bg-[#ff4d5e]/12 text-[#be123c]">
              <AlertTriangle className="size-6" />
            </div>
            <h1 className="font-display text-2xl text-[#1d1a1c]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5c5156]">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1d1a1c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#322b2f]"
            >
              <RefreshCw className="size-4" />
              Return to Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
