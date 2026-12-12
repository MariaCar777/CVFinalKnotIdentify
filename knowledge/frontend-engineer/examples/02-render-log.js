for (const r of rows) { const u = URL.createObjectURL(r.result); img.src = u; img.onload = () => URL.revokeObjectURL(u); }
