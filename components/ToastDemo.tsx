"use client";

import { useToast } from "@/hooks/useToast";

/**
 * Toast System Demo Component
 * 
 * Use this to test the toast notification system.
 * Add it to any page route like /test-toasts
 */
export function ToastDemo() {
  const { showToast } = useToast();

  return (
    <div className="min-h-screen bg-surface p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-5xl font-black uppercase mb-8">Toast System Demo</h1>
        
        <p className="text-on-surface-variant mb-12">
          Click any button below to trigger a toast notification. They will appear above the bottom navigation.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Success */}
          <button
            onClick={() => showToast("✅ Operation successful!", "success", 3000)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 font-bold uppercase transition-colors"
          >
            Success (3s)
          </button>

          {/* Error */}
          <button
            onClick={() => showToast("❌ Something went wrong", "error", 4000)}
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 font-bold uppercase transition-colors"
          >
            Error (4s)
          </button>

          {/* Info */}
          <button
            onClick={() => showToast("ℹ️ Loading data...", "info", 2000)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 font-bold uppercase transition-colors"
          >
            Info (2s)
          </button>

          {/* Warning */}
          <button
            onClick={() => showToast("⚠️ Warning: This is important", "warning", 5000)}
            className="bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-3 font-bold uppercase transition-colors"
          >
            Warning (5s)
          </button>

          {/* No auto-dismiss */}
          <button
            onClick={() => showToast("🔔 Manual close only (click X to dismiss)", "info", 0)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 font-bold uppercase transition-colors col-span-full"
          >
            No Auto-Dismiss
          </button>

          {/* Multiple */}
          <button
            onClick={() => {
              showToast("First toast 🥇", "success", 2000);
              setTimeout(() => showToast("Second toast 🥈", "info", 2000), 300);
              setTimeout(() => showToast("Third toast 🥉", "warning", 2000), 600);
            }}
            className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-on-primary px-6 py-3 font-bold uppercase transition-opacity col-span-full"
          >
            Multiple Toasts (3 at once)
          </button>
        </div>

        {/* Info Box */}
        <div className="mt-12 bg-surface-container-low p-6 border-l-4 border-primary">
          <h2 className="font-bold text-lg mb-3">About this demo:</h2>
          <ul className="space-y-2 text-sm text-on-surface-variant">
            <li>✅ Toasts appear above the bottom navigation</li>
            <li>✅ Each toast has a unique color and icon based on type</li>
            <li>✅ Click the X button to close manually</li>
            <li>✅ Auto-dismiss after the specified time</li>
            <li>✅ Multiple toasts can be shown at once</li>
            <li>✅ Smooth fade-in and slide-up animations</li>
          </ul>
        </div>

        {/* Usage Guide */}
        <div className="mt-12 bg-surface-container-low p-6 border-l-4 border-secondary">
          <h2 className="font-bold text-lg mb-3">How to use in your components:</h2>
          <pre className="bg-surface p-4 text-xs text-primary overflow-x-auto rounded">
{`import { useToast } from "@/hooks/useToast";

export function MyComponent() {
  const { showToast } = useToast();

  const handleAction = async () => {
    try {
      await someAction();
      showToast("Success!", "success");
    } catch (e) {
      showToast("Error occurred", "error");
    }
  };

  return <button onClick={handleAction}>Click me</button>;
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
