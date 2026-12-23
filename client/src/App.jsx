import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus, Printer, Search, Package, CheckCircle2, Scale, ArrowUpRight,
  X, ChevronDown, Gem, RefreshCw, Trash2, AlertCircle, Settings, LayoutDashboard, Save, SlidersHorizontal
} from "lucide-react";
import { createTag, deleteTag, getStats, getTags, updateTagStatus, getPrinterSettings, updatePrinterSettings } from "./api";

const initialForm = {
  tagNo: "", product: "", metal: "Gold", gross: "", net: "", diamond: "0", pcs: "0", stone: "0"
};
const weight = value => Number(value || 0).toFixed(3);
const defaultPrinterSettings = { brand: "JEWEL STOCK", width: 90, height: 15, copies: 1, bodyWidth: 65, offsetX: 0, offsetY: 0 };

const CODE128_PATTERNS = ["212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313", "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111", "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141", "114131", "311141", "411131", "211412", "211214", "211232", "2331112"];

        function barcodeSvg(text) {
          if (!/^[\x20-\x7e]+$/.test(text)) return '';
          const codes = [104]; // Start B
          let index = 0;
          while (index < text.length) {
            const remaining = text.slice(index);
            if (/^\d{4,}$/.test(remaining) && remaining.length % 2 === 0) {
              codes.push(99); // Switch to C: each symbol encodes two digits.
              while (index < text.length) {
                codes.push(Number(text.slice(index, index + 2)));
                index += 2;
              }
            } else {
              codes.push(text.charCodeAt(index) - 32);
              index += 1;
            }
          }
          const checksum = codes.reduce((sum, code, position) =>
            sum + code * (position === 0 ? 1 : position), 0) % 103;
          codes.push(checksum, 106);
          let x = 10;
          const bars = [];
          for (const code of codes) {
            const widths = CODE128_PATTERNS[code];
            for (let part = 0; part < widths.length; part++) {
              const width = Number(widths[part]);
              if (part % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${width}" height="40"/>`);
              x += width;
            }
          }
          return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 10} 40"
            preserveAspectRatio="none" role="img" aria-label="Barcode ${escapeHtml(text)}">
            <rect width="100%" height="100%" fill="white"/>
            <g fill="black">${bars.join('')}</g>
          </svg>`;
        }

function App() {
  const [tags, setTags] = useState([]);
  const [stats, setStats] = useState({ totalTags: 0, availableTags: 0, outTags: 0, availableWeight: 0 });
  const [search, setSearch] = useState("");
  const [metal, setMetal] = useState("All");
  const [status, setStatus] = useState("All");
  const [selected, setSelected] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState("inventory");
  const [printerSettings, setPrinterSettings] = useState(defaultPrinterSettings);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const notify = message => {
    setToast(message);
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(""), 2400);
  };

  const loadData = useCallback(async () => {
    try {
      const [tagResult, statsResult] = await Promise.all([
        getTags({ search, metal, status }),
        getStats()
      ]);
      setTags(tagResult.data);
      setStats(statsResult.data);
      setSelected(current => current.filter(id => tagResult.data.some(tag => tag._id === id)));
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, metal, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 250);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    getPrinterSettings()
      .then(result => setPrinterSettings({ ...defaultPrinterSettings, ...result.data }))
      .catch(err => notify(err.message))
      .finally(() => setSettingsLoading(false));
  }, []);

  const selectedTags = useMemo(
    () => tags.filter(tag => selected.includes(tag._id)),
    [tags, selected]
  );

  const handleAdd = async event => {
    event.preventDefault();
    setError("");
    try {
      await createTag({
        ...form,
        tagNo: form.tagNo.trim().toUpperCase(),
        product: form.product.trim(),
        gross: Number(form.gross),
        net: Number(form.net),
        diamond: Number(form.diamond || 0),
        pcs: Number(form.pcs || 0),
        stone: Number(form.stone || 0)
      });
      setForm(initialForm);
      setModalOpen(false);
      notify("Stock tag added successfully.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggle = async tag => {
    try {
      const nextStatus = tag.status === "Available" ? "Out" : "Available";
      await updateTagStatus(tag._id, nextStatus);
      notify(`${tag.tagNo} marked ${nextStatus.toLowerCase()}.`);
      await loadData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDelete = async tag => {
    if (!window.confirm(`Delete tag ${tag.tagNo}? This cannot be undone.`)) return;
    try {
      await deleteTag(tag._id);
      setSelected(current => current.filter(id => id !== tag._id));
      notify(`${tag.tagNo} deleted.`);
      await loadData();
    } catch (err) {
      notify(err.message);
    }
  };

  const toggleOne = id => setSelected(current =>
    current.includes(id) ? current.filter(item => item !== id) : [...current, id]
  );

  const allVisibleSelected = tags.length > 0 && tags.every(tag => selected.includes(tag._id));
  const toggleAll = () => setSelected(current => allVisibleSelected
    ? current.filter(id => !tags.some(tag => tag._id === id))
    : [...new Set([...current, ...tags.map(tag => tag._id)])]
  );

  const savePrinterSettings = async event => {
    event.preventDefault();
    setSettingsSaving(true);
    try {
      const result = await updatePrinterSettings({
        ...printerSettings,
        width: Number(printerSettings.width), height: Number(printerSettings.height),
        copies: Number(printerSettings.copies), bodyWidth: Number(printerSettings.bodyWidth),
        offsetX: Number(printerSettings.offsetX), offsetY: Number(printerSettings.offsetY)
      });
      setPrinterSettings({ ...defaultPrinterSettings, ...result.data });
      notify("Printer settings saved.");
    } catch (err) { notify(err.message); }
    finally { setSettingsSaving(false); }
  };

  const printTags = list => {
    if (!list.length) return notify("Select at least one tag to print.");
    const settings = printerSettings;
    const copies = Math.max(1, Math.min(100, Number(settings.copies) || 1));
    const printWindow = window.open("", "_blank", "width=700,height=500");
    if (!printWindow) return notify("Please allow pop-ups to print labels.");
    const labels = list.flatMap(tag => Array.from({ length: copies }, () => `
      <section class="print-page">
        <div class="tag" style="width:${settings.width}mm;height:${settings.height}mm;--body:${settings.bodyWidth}mm">
          <div class="tag-body" style="left:${settings.offsetX}mm;top:${1.5 + Number(settings.offsetY)}mm;width:${settings.bodyWidth}mm;height:${Number(settings.height) - 3}mm">
            <div class="tag-brand">${escapeHtml(settings.brand || "JEWEL STOCK")}</div>
            <div class="tag-no">${escapeHtml(tag.tagNo)}</div>
            <div class="tag-barcode">${barcodeSvg(tag.tagNo)}</div>
            <div class="tag-weights">
              <div><strong>G.Wt</strong><strong class="weight-colon">:</strong><b>${weight(tag.gross)}g</b></div>
              <div class="diamond-pcs-row"><strong>Dia Wt</strong><strong class="weight-colon">:</strong><b>${Number(tag.diamond || 0).toFixed(3)}cts/${Math.trunc(Number(tag.pcs || 0))}</b></div>
              <div><strong>N.Wt</strong><strong class="weight-colon">:</strong><b>${weight(tag.net)}g</b></div>
            </div>
          </div>
        </div>
      </section>`)).join("");
    printWindow.document.write(`<!doctype html><html><head><title>Print Jewel Tags</title>
      <style>
        *{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font-family:Arial,sans-serif}
        .print-page{width:${settings.width}mm;height:${settings.height}mm;overflow:hidden;break-after:page;page-break-after:always}
        .print-page:last-child{break-after:auto;page-break-after:auto}
        .tag{display:block;position:relative;padding:0;background:transparent;overflow:hidden;isolation:isolate;color:#000}
        .tag:before{content:"";position:absolute;left:0;top:0;width:var(--body);height:100%;background:#fff;border-radius:2mm;z-index:-1}
        .tag:after{content:"";position:absolute;left:var(--body);right:0;top:calc(50% - 1.5mm);height:3mm;background:#fff;border-radius:0 2mm 2mm 0;z-index:-1}
        .tag-body{position:absolute;display:grid;grid-template-columns:50% 50%;grid-template-rows:repeat(3,minmax(0,1fr));align-items:center;font-family:Arial,sans-serif}
        .tag-brand,.tag-no{padding:0 3mm;min-width:0;white-space:nowrap;overflow:hidden;text-align:center;line-height:1.1;margin:0}
        .tag-brand{grid-column:1;grid-row:1;font-size:9pt;font-weight:700}.tag-no{grid-column:1;grid-row:2;font-size:7pt;font-weight:600}
        .tag-barcode{grid-column:1;grid-row:3;padding:0 1.5mm;transform:translateX(1mm);align-self:stretch;display:flex;align-items:center;min-width:0}
        .tag-barcode svg{display:block;width:92%;margin-inline:auto;height:3.5mm}
        .tag-weights{grid-column:2;grid-row:1/4;align-self:stretch;min-width:0;padding:0 1.5mm 0 1.2mm;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));align-items:center;font-size:6.9pt;line-height:1.1;font-weight:700;font-variant-numeric:tabular-nums}
        .tag-weights div{display:grid;grid-template-columns:8.5mm 1mm minmax(0,1fr);column-gap:.35mm;justify-content:start;min-width:0;white-space:nowrap}
        .tag-weights .weight-colon{text-align:center}.tag-weights b{min-width:0;font-size:inherit;font-weight:700;letter-spacing:-.15px}
        @page{size:${settings.width}mm ${settings.height}mm;margin:0}
        @media print{html,body{margin:0!important;padding:0!important}.tag:before,.tag:after{display:none}.tag{background:#fff}}
      </style></head><body>${labels}<script>window.onload=()=>{window.print();window.onafterprint=()=>window.close()}<\/script></body></html>`);
    printWindow.document.close();
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">J</span>
          <span className="brand-copy">JEWEL<span>STOCK</span><small>INVENTORY DESK</small></span>
        </a>
        <div className="top-actions">
          <span className="server-status"><i /> MongoDB connected through API</span>
          <button className="btn btn-outline header-nav-btn" onClick={() => setActivePage("inventory")}><LayoutDashboard size={15} /> Stock</button>
          <button className="btn btn-outline header-nav-btn" onClick={() => setActivePage("settings")}><Settings size={15} /> Settings</button>
          <button className="btn btn-dark" onClick={() => printTags(tags.filter(tag => tag.status === "Available"))}>
            <Printer size={15} /> Print available
          </button>
        </div>
      </header>

      <main className="page">
        {activePage === "settings" ? (
          <section className="settings-page">
            <div className="welcome">
              <div><p className="eyebrow">PREFERENCES</p><h1>Printer <span>settings.</span></h1><p className="muted">Configure your jewellery tag dimensions and print alignment.</p></div>
              <button className="btn btn-outline" onClick={() => setActivePage("inventory")}><LayoutDashboard size={15} /> Back to stock</button>
            </div>
            <form className="settings-panel" onSubmit={savePrinterSettings}>
              <div className="panel-heading"><div><p className="eyebrow">TAG PRINTER</p><h2>Label configuration</h2></div><span className="count-pill">Saved to MongoDB</span></div>
              {settingsLoading ? <div className="loading">Loading printer settings...</div> : <>
                <div className="settings-form-grid">
                  <FormField label="Brand name"><input maxLength="36" value={printerSettings.brand} onChange={e => setPrinterSettings({ ...printerSettings, brand: e.target.value })} placeholder="e.g. SMK Jewellers" /></FormField>
                  <FormField label="Default copies"><input type="number" min="1" max="100" value={printerSettings.copies} onChange={e => setPrinterSettings({ ...printerSettings, copies: e.target.value })} /></FormField>
                  <div className="settings-section-title">LABEL SIZE</div>
                  <FormField label="Label width (mm)"><input type="number" min="40" max="120" step="0.1" value={printerSettings.width} onChange={e => setPrinterSettings({ ...printerSettings, width: e.target.value })} /></FormField>
                  <FormField label="Label height (mm)"><input type="number" min="15" max="80" step="0.1" value={printerSettings.height} onChange={e => setPrinterSettings({ ...printerSettings, height: e.target.value })} /></FormField>
                  <FormField label="Body width (mm)"><input type="number" min="40" max="90" step="0.5" value={printerSettings.bodyWidth} onChange={e => setPrinterSettings({ ...printerSettings, bodyWidth: e.target.value })} /></FormField>
                  <div className="settings-section-title">PRINT ALIGNMENT</div>
                  <FormField label="Move right (mm)"><input type="number" min="-5" max="5" step="0.5" value={printerSettings.offsetX} onChange={e => setPrinterSettings({ ...printerSettings, offsetX: e.target.value })} /></FormField>
                  <FormField label="Move down (mm)"><input type="number" min="-3" max="3" step="0.5" value={printerSettings.offsetY} onChange={e => setPrinterSettings({ ...printerSettings, offsetY: e.target.value })} /></FormField>
                  <div className="settings-help"><SlidersHorizontal size={16} /> Positive values move the print right/down. Negative values move it left/up.</div>
                </div>
                <div className="settings-actions"><p>Default label: {printerSettings.width} × {printerSettings.height} mm · Print area: {printerSettings.bodyWidth} mm</p><button className="btn btn-gold" type="submit" disabled={settingsSaving}><Save size={15} /> {settingsSaving ? "Saving..." : "Save settings"}</button></div>
              </>}
            </form>
          </section>
        ) : (
          <>
        <section className="welcome">
          <div>
            <p className="eyebrow">STOCK OVERVIEW</p>
            <h1>Good day. <span>Your stock, at a glance.</span></h1>
            <p className="muted">Track jewellery tags, check available weight and print labels.</p>
          </div>
          <button className="btn btn-gold" onClick={() => { setError(""); setForm(initialForm); setModalOpen(true); }}>
            <Plus size={16} /> Add stock tag
          </button>
        </section>

        <section className="stats-grid">
          <StatCard label="Total tags" value={stats.totalTags} note="All stock entries" icon={<Package />} />
          <StatCard label="Available tags" value={stats.availableTags} note="Ready for sale" icon={<CheckCircle2 />} />
          <StatCard label="Available weight" value={<>{weight(stats.availableWeight)} <em>g</em></>} note="Available net weight" icon={<Scale />} />
          <StatCard label="Tags out" value={stats.outTags} note="Marked as sold / out" icon={<ArrowUpRight />} />
        </section>

        <section className="inventory-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">INVENTORY</p><h2>Tag register</h2></div>
            <span className="count-pill">{tags.length} {tags.length === 1 ? "tag" : "tags"}</span>
          </div>

          <div className="toolbar">
            <label className="searchbox"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tag number or product..." /></label>
            <label className="select-wrap"><select value={metal} onChange={e => setMetal(e.target.value)}><option>All</option><option>Gold</option><option>Silver</option></select><ChevronDown size={14} /></label>
            <label className="select-wrap"><select value={status} onChange={e => setStatus(e.target.value)}><option>All</option><option>Available</option><option>Out</option></select><ChevronDown size={14} /></label>
            <button className="icon-btn refresh-btn" title="Refresh stock" onClick={loadData}><RefreshCw size={15} /></button>
          </div>

          <div className="table-wrap">
            <table>
              <thead><tr>
                <th className="check-cell"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="Select all visible tags" /></th>
                <th>TAG NUMBER</th><th>PRODUCT</th><th>METAL</th><th>GROSS WT.</th><th>NET WT.</th><th>STATUS</th><th>ACTION</th>
              </tr></thead>
              <tbody>
                {tags.map(tag => <tr key={tag._id}>
                  <td><input type="checkbox" checked={selected.includes(tag._id)} onChange={() => toggleOne(tag._id)} aria-label={`Select ${tag.tagNo}`} /></td>
                  <td className="tag-number">{tag.tagNo}</td>
                  <td className="product-name">{tag.product}</td>
                  <td><span className={`metal-pill ${tag.metal.toLowerCase()}`}>{tag.metal}</span></td>
                  <td className="weight">{weight(tag.gross)} g</td>
                  <td className="weight">{weight(tag.net)} g</td>
                  <td><span className={`status ${tag.status.toLowerCase()}`}>{tag.status}</span></td>
                  <td className="actions">
                    <button className="small-btn" onClick={() => handleToggle(tag)}>{tag.status === "Available" ? "Mark out" : "Return"}</button>
                    <button className="delete-btn" title="Delete tag" onClick={() => handleDelete(tag)}><Trash2 size={14} /></button>
                  </td>
                </tr>)}
              </tbody>
            </table>
            {!loading && tags.length === 0 && <div className="empty"><Gem size={25} /><strong>No tags found</strong><span>Try another search or add a stock tag.</span></div>}
            {loading && <div className="loading">Loading stock...</div>}
          </div>
          <div className="table-footer">
            <span>{selected.length ? `${selected.length} tag(s) selected` : "No tags selected"}</span>
            <div><button className="link-btn" onClick={() => printTags(selectedTags)}><Printer size={14} /> Print selected</button><button className="link-btn" onClick={() => setSelected([])}>Clear selection</button></div>
          </div>
        </section>
        <footer>JEWELSTOCK <span>•</span> MERN INVENTORY APPLICATION</footer>
          </>
        )}
      </main>

      {modalOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModalOpen(false); }}>
        <form className="modal" onSubmit={handleAdd}>
          <div className="modal-head"><div><p className="eyebrow">NEW INVENTORY</p><h2>Add stock tag</h2></div><button type="button" className="close-btn" onClick={() => setModalOpen(false)}><X /></button></div>
          <div className="form-grid">
            <FormField label="Tag number"><input required value={form.tagNo} onChange={e => setForm({ ...form, tagNo: e.target.value })} placeholder="e.g. GLD009" /></FormField>
            <FormField label="Product name"><input required value={form.product} onChange={e => setForm({ ...form, product: e.target.value })} placeholder="e.g. Gold Chain" /></FormField>
            <FormField label="Metal"><select value={form.metal} onChange={e => setForm({ ...form, metal: e.target.value })}><option>Gold</option><option>Silver</option></select></FormField>
            <FormField label="Gross weight (g)"><input required type="number" min="0.001" step="0.001" value={form.gross} onChange={e => setForm({ ...form, gross: e.target.value })} placeholder="0.000" /></FormField>
            <FormField label="Net weight (g)"><input required type="number" min="0.001" step="0.001" value={form.net} onChange={e => setForm({ ...form, net: e.target.value })} placeholder="0.000" /></FormField>
            <FormField label="Diamond (cts)"><input type="number" min="0" step="0.001" value={form.diamond} onChange={e => setForm({ ...form, diamond: e.target.value })} /></FormField>
            <FormField label="PCS"><input type="number" min="0" step="1" value={form.pcs} onChange={e => setForm({ ...form, pcs: e.target.value })} /></FormField>
            <FormField label="Stone weight (g)"><input type="number" min="0" step="0.001" value={form.stone} onChange={e => setForm({ ...form, stone: e.target.value })} /></FormField>
          </div>
          {error && <p className="form-error"><AlertCircle size={14} /> {error}</p>}
          <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-gold">Save tag</button></div>
        </form>
      </div>}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function StatCard({ label, value, note, icon }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{note}</small></article>;
}
function FormField({ label, children }) {
  return <label className="form-field"><span>{label}</span>{children}</label>;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

export default App;