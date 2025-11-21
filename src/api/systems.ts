const API = "http://localhost:3001";

export async function getSystems() {
  const res = await fetch(`${API}/systems`);
  return res.json();
}

export async function addSystem(system: any) {
  const res = await fetch(`${API}/systems`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(system)
  });
  return res.json();
}

export async function updateSystem(id: number, system: any) {
  const res = await fetch(`${API}/systems/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(system)
  });
  return res.json();
}
