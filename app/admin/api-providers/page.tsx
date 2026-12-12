"use client";

import { useEffect, useState } from "react";

type Provider = {
  id: number;
  name: string;
  apiUrl: string;
  apiKey: string;
  type: string;
  markup: string;
  enabled: boolean;
  autoSync: boolean;
  serviceCount: number;
};

const emptyForm = {
  name: "",
  apiUrl: "",
  apiKey: "",
  type: "SMM",
  markup: "25",
  enabled: true,
  autoSync: true,
};

export default function ApiProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<number | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Provider | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadProviders() {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/api-providers", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load providers");
      }

      setProviders(data.providers || []);
    } catch (err: any) {
      setError(err.message || "Failed to load providers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProviders();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setMessage("");
    setError("");
    setShowModal(true);
  }

  function openEdit(provider: Provider) {
    setEditing(provider);

    setForm({
      name: provider.name,
      apiUrl: provider.apiUrl,
      apiKey: provider.apiKey,
      type: provider.type,
      markup: provider.markup,
      enabled: provider.enabled,
      autoSync: provider.autoSync,
    });

    setMessage("");
    setError("");
    setShowModal(true);
  }

  async function saveProvider(e: React.FormEvent) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/admin/api-providers", {
        method: editing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editing
            ? { id: editing.id, ...form }
            : form
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save provider");
      }

      setShowModal(false);
      setMessage(
        editing
          ? "Provider updated successfully."
          : "Provider added successfully."
      );

      await loadProviders();
    } catch (err: any) {
      setError(err.message || "Failed to save provider");
    } finally {
      setSaving(false);
    }
  }

  async function testProvider(provider: Provider) {
    try {
      setTesting(provider.id);
      setError("");
      setMessage("");

      const response = await fetch(
        "/api/admin/api-providers/test",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            providerId: provider.id,
          }),
        }
      );

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || "Connection failed");
      }

      setMessage(
        data.balance
          ? `✓ ${provider.name} connected. Balance: ${data.balance}${data.currency ? ` ${data.currency}` : ""}`
          : `✓ ${provider.name} connection successful.`
      );
    } catch (err: any) {
      setError(
        `${provider.name}: ${err.message || "Connection failed"}`
      );
    } finally {
      setTesting(null);
    }
  }

  async function deleteProvider(provider: Provider) {
    const warning =
      provider.serviceCount > 0
        ? `${provider.serviceCount} service(s) are linked to this provider. Delete provider anyway?`
        : `Delete ${provider.name}?`;

    if (!confirm(warning)) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        "/api/admin/api-providers",
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: provider.id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Delete failed");
      }

      setMessage(
        `Provider deleted. ${data.deletedServices || 0} linked service(s) detached.`
      );

      await loadProviders();
    } catch (err: any) {
      setError(err.message || "Delete failed");
    }
  }

  return (
    <div className="min-h-screen bg-[#07090f] text-white p-4 md:p-6">
      <div className="mx-auto max-w-7xl">

        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">
              API Providers
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Manage all your SMM API providers from one place.
            </p>
          </div>

          <button
            onClick={openAdd}
            className="rounded-xl bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500"
          >
            + Add API
          </button>
        </div>

        {message && (
          <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d111a]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="border-b border-white/10 bg-white/[0.03]">
                <tr className="text-left text-xs uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-4">Provider</th>
                  <th className="px-5 py-4">API URL</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Markup</th>
                  <th className="px-5 py-4">Services</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      Loading providers...
                    </td>
                  </tr>
                ) : providers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center"
                    >
                      <div className="mb-3 text-4xl">🔌</div>
                      <div className="font-semibold text-gray-300">
                        No API providers yet
                      </div>
                      <div className="mt-1 text-sm text-gray-500">
                        Add your first provider to get started.
                      </div>
                    </td>
                  </tr>
                ) : (
                  providers.map((provider) => (
                    <tr
                      key={provider.id}
                      className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <div className="font-semibold">
                          {provider.name}
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          ID #{provider.id}
                        </div>
                      </td>

                      <td className="max-w-[260px] truncate px-5 py-4 text-sm text-gray-400">
                        {provider.apiUrl}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300">
                          {provider.type}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm">
                        {provider.markup}%
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {provider.serviceCount}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            provider.enabled
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {provider.enabled ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => testProvider(provider)}
                            disabled={testing === provider.id}
                            className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5 disabled:opacity-50"
                          >
                            {testing === provider.id
                              ? "Testing..."
                              : "Test"}
                          </button>

                          <button
                            onClick={() => openEdit(provider)}
                            className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => deleteProvider(provider)}
                            className="rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0d111a] shadow-2xl">

            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold">
                  {editing ? "Edit API Provider" : "Add API Provider"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Configure your provider connection.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="text-xl text-gray-500 hover:text-white"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveProvider} className="space-y-5 p-6">
              <div className="grid gap-5 md:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Provider Name
                  </label>

                  <input
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                      })
                    }
                    placeholder="Example: SMM Provider"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 outline-none focus:border-violet-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    API Type
                  </label>

                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#111722] px-4 py-3 outline-none focus:border-violet-500"
                  >
                    <option value="SMM">SMM API</option>
                    <option value="CUSTOM">Custom API</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    API URL
                  </label>

                  <input
                    value={form.apiUrl}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        apiUrl: e.target.value,
                      })
                    }
                    placeholder="https://example.com/api/v2"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 outline-none focus:border-violet-500"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    API Key
                  </label>

                  <input
                    type="password"
                    value={form.apiKey}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        apiKey: e.target.value,
                      })
                    }
                    placeholder="Enter API key"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 outline-none focus:border-violet-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Markup %
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.markup}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        markup: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div className="flex items-end gap-5 pb-1">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={form.enabled}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          enabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4"
                    />
                    <span className="text-sm text-gray-300">
                      Active
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={form.autoSync}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          autoSync: e.target.checked,
                        })
                      }
                      className="h-4 w-4"
                    />
                    <span className="text-sm text-gray-300">
                      Auto Sync
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold hover:bg-violet-500 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editing
                    ? "Update Provider"
                    : "Add Provider"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
