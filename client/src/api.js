const API = "/api";

async function request(url, options = {}) {
  const response = await fetch(`${API}${url}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Something went wrong.");
  return result;
}

export const getTags = (filters = {}) => {
  const params = new URLSearchParams(filters);
  return request(`/tags?${params.toString()}`);
};
export const getStats = () => request("/tags/stats");
export const createTag = (data) => request("/tags", {
  method: "POST",
  body: JSON.stringify(data)
});
export const updateTagStatus = (id, status) => request(`/tags/${id}/status`, {
  method: "PATCH",
  body: JSON.stringify({ status })
});
export const deleteTag = (id) => request(`/tags/${id}`, { method: "DELETE" });
export const getPrinterSettings = () => request("/settings/printer");
export const updatePrinterSettings = (data) => request("/settings/printer", {
  method: "PUT",
  body: JSON.stringify(data)
});
