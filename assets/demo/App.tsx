// Every NS Design component in one React screen. Icons are inline here so the demo has no
// dependencies; in an app use lucide-react with strokeWidth={2.75}.
import { useState } from "react";
import {
  Accordion, Alert, Avatar, AvatarGroup, Badge, Breadcrumbs, Button, Card, CardFoot, CardHead, Checkbox, Chip, ChoiceCard, ChoiceGroup,
  CodeBlock, CommandPalette, Drawer, Dropzone, EmptyState, Field, Input, Kbd, ListGroup, ListOption, Menu, Modal, Navbar, NumberField,
  Pagination, Progress, RadioGroup, SearchField, SegmentedControl, Select, Setting, Sidebar, Skeleton, Slider, Spinner, Stat, Steps,
  Switch, TabBar, Table, Tabs, TagInput, Textarea, Timeline, Tooltip, useTheme, useToast, type Column,
} from "./ui";

const I = ({ d }: { d: string }) => (
  <svg className="kl-ico" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);
const ic = {
  dots: "M5 12h.01M12 12h.01M19 12h.01", edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4", copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  trash: "M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2", moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  home: "M3 10.5 12 3l9 7.5V20h-6v-6H9v6H3z", folder: "M3 5h6l2 2.5h10V20H3z", inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v8H2v-8z",
  gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3", rocket: "M9 15l-3-3c1-4 4-8 12-9-1 8-5 11-9 12zM5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2",
  users: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7",
  check: "M5 12.5l4.5 4.5L19 7.5", star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", plus: "M12 5v14M5 12h14", panel: "M3 4h18v16H3zM15 4v16",
};

type Row = { name: string; status: "live" | "review" | "draft"; owner: string; size: string };
const rows: Row[] = [
  { name: "zihin", status: "live", owner: "Enes", size: "12,4 MB" },
  { name: "blazon", status: "review", owner: "Ayşe", size: "3,1 MB" },
  { name: "keyboard-watcher", status: "draft", owner: "Mert", size: "860 KB" },
];
const STATUS = { live: <Badge tone="ok">Yayında</Badge>, review: <Badge tone="warn">İncelemede</Badge>, draft: <Badge tone="quiet">Taslak</Badge> };
const columns: Column<Row>[] = [
  { key: "name", header: "Proje", render: (r) => r.name },
  { key: "status", header: "Durum", render: (r) => STATUS[r.status] },
  { key: "owner", header: "Sahip", render: (r) => r.owner, dim: true },
  { key: "size", header: "Boyut", render: (r) => r.size, align: "right" },
];

export default function App() {
  const { mode, toggle } = useTheme();
  const toast = useToast();
  const [page, setPage] = useState<"comp" | "docs">("comp");
  const [query, setQuery] = useState("");
  const [fw, setFw] = useState<"tauri" | "vite" | "html" | "electron" | "">("tauri");
  const [lang, setLang] = useState<"tr" | "en">("tr");
  const [notif, setNotif] = useState(true);
  const [boot, setBoot] = useState(false);
  const [terms, setTerms] = useState(true);
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [tags, setTags] = useState({ design: true, code: false, motion: true });
  const [vol, setVol] = useState(40);
  const [layout, setLayout] = useState<"list" | "grid" | "cal">("list");
  const [tier, setTier] = useState<"me" | "pro" | "team">("me");
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [view, setView] = useState<"genel" | "tema" | "kisa">("genel");
  const [prog, setProg] = useState(0.35);
  const [open, setOpen] = useState(false);
  const [alert, setAlert] = useState(true);
  const [side, setSide] = useState<"inbox" | "projects" | "settings">("inbox");
  const [tab, setTab] = useState<"home" | "projects" | "me">("home");
  const [pageNo, setPageNo] = useState(4);
  const [step, setStep] = useState(1);
  const [seats, setSeats] = useState(3);
  const [labels, setLabels] = useState(["tasarım", "tauri"]);
  const [drawer, setDrawer] = useState(false);
  const [cmd, setCmd] = useState(false);

  return (
    <>
      <Navbar brand={<>NS <em>Design</em></>} active={page} onNavigate={setPage}
        links={[{ value: "comp", label: "Bileşenler" }, { value: "docs", label: "Belgeler" }]}
        actions={<>
          <Button size="sm" icon aria-label="Temayı değiştir" onClick={toggle}><I d={mode === "dark" ? ic.sun : ic.moon} /></Button>
          <Menu align="end" trigger={<Button size="sm" icon aria-label="Hesap"><I d={ic.user} /></Button>} items={[
            { section: "Enes" },
            { label: "Profil", icon: <I d={ic.user} /> },
            { label: "Ayarlar", icon: <I d={ic.gear} />, shortcut: "Ctrl ," },
            { separator: true },
            { label: "Çıkış yap", danger: true },
          ]} />
        </>} />

      <div className="kl-container kl-stack is-loose">
        <header className="kl-stack is-tight">
          <p className="kl-eyebrow">React kiti</p>
          <h1 className="kl-display">NS <em>Design</em></h1>
          <p className="kl-lead">Aynı sınıflar, aynı yaylar, React bileşeni olarak.</p>
        </header>

        {alert && <Alert title="12 yeni bileşen" onClose={() => setAlert(false)}>Akordeon, yol izi, sayfalama, adımlar, sayı alanı, etiket girişi, çekmece, komut paleti, istatistik, zaman çizelgesi, dosya bırakma ve kod bloğu.</Alert>}

        <div className="kl-grid" style={{ gridAutoFlow: "dense" }}>
          <Card>
            <CardHead title="Butonlar ve menü" description="Bas, bırak, menüyü aç." aside={
              <Menu align="end" trigger={<Button variant="ghost" size="sm" icon aria-label="Diğer işlemler"><I d={ic.dots} /></Button>} items={[
                { label: "Düzenle", icon: <I d={ic.edit} />, onSelect: () => toast.show("Düzenle") },
                { label: "Kopyala", icon: <I d={ic.copy} />, shortcut: "Ctrl D", onSelect: () => toast.show("Kopyalandı") },
                { separator: true },
                { label: "Sil", icon: <I d={ic.trash} />, danger: true, onSelect: () => setOpen(true) },
              ]} />} />
            <div className="kl-row">
              <Button variant="primary" onClick={() => toast.show("Kaydedildi", { tone: "ok" })}>Kaydet</Button>
              <Button>Vazgeç</Button>
              <Button variant="ghost">Atla</Button>
              <Tooltip content="Yeni proje"><Button icon aria-label="Ekle">+</Button></Tooltip>
            </div>
          </Card>

          <Card>
            <CardHead title="Form" />
            <div className="kl-stack">
              <SearchField value={query} onChange={setQuery} placeholder="Projelerde ara" />
              <Field label="Çerçeve" htmlFor="fw" hint={`Seçim: ${fw || "yok"}`}>
                <Select id="fw" value={fw} onChange={setFw} options={[
                  { value: "tauri", label: "Tauri + React", description: "Masaüstü, küçük paket" },
                  { value: "vite", label: "Vite + React" },
                  { value: "html", label: "Düz HTML" },
                  { value: "electron", label: "Electron", disabled: true },
                ]} />
              </Field>
              <Field label="Not" htmlFor="note"><Textarea id="note" placeholder="Kısa bir açıklama" /></Field>
              <Field label="Ad" htmlFor="nm"><Input id="nm" placeholder="örnek: zihin" /></Field>
            </div>
          </Card>

          <Card>
            <CardHead title="Anahtar, onay, radyo" />
            <div className="kl-stack">
              <Switch between checked={notif} onChange={setNotif}>Bildirimler</Switch>
              <Checkbox checked={terms} onChange={setTerms}>Şartları kabul ediyorum</Checkbox>
              <RadioGroup legend="Plan" value={plan} onChange={setPlan} options={[{ value: "free", label: "Ücretsiz" }, { value: "pro", label: "Pro" }]} />
            </div>
          </Card>

          <Card>
            <CardHead title="Chip, slider, segment" />
            <div className="kl-stack">
              <div className="kl-chips" role="group" aria-label="Etiketler">
                <Chip checked={tags.design} onChange={(c) => setTags({ ...tags, design: c })}>Tasarım</Chip>
                <Chip checked={tags.code} onChange={(c) => setTags({ ...tags, code: c })}>Kod</Chip>
                <Chip checked={tags.motion} onChange={(c) => setTags({ ...tags, motion: c })}>Animasyon</Chip>
              </div>
              <Field label={`Ses ${vol}`} htmlFor="vol"><Slider id="vol" value={vol} onChange={setVol} /></Field>
              <SegmentedControl size="sm" aria-label="Görünüm" value={layout} onChange={setLayout}
                items={[{ value: "list", label: "Liste" }, { value: "grid", label: "Izgara" }, { value: "cal", label: "Takvim" }]} />
            </div>
          </Card>

          <Card className="demo-wide" style={{ gridColumn: "1 / -1" }}>
            <CardHead title="Seçim kartları" description="Açıklama gerektiren önemli seçimler için." />
            <ChoiceGroup aria-label="Plan seç">
              <ChoiceCard name="tier" checked={tier === "me"} onChange={() => setTier("me")} icon={<I d={ic.user} />} title="Kişisel" description="Tek kişi · Ücretsiz" />
              <ChoiceCard name="tier" checked={tier === "pro"} onChange={() => setTier("pro")} icon={<I d={ic.rocket} />} title="Pro" description="Senkron ve yedek · ₺99/ay" />
              <ChoiceCard name="tier" checked={tier === "team"} onChange={() => setTier("team")} icon={<I d={ic.users} />} title="Takım" description="Ortak alanlar · ₺299/ay" />
            </ChoiceGroup>
          </Card>

          <Card>
            <CardHead title="Liste ve ayarlar" />
            <div className="kl-stack">
              <ListGroup radio aria-label="Tema">
                <ListOption name="th" checked={theme === "system"} onChange={() => setTheme("system")} label="Sistem" description="Cihazı izler" />
                <ListOption name="th" checked={theme === "light"} onChange={() => setTheme("light")} label="Açık" />
                <ListOption name="th" checked={theme === "dark"} onChange={() => setTheme("dark")} label="Koyu" />
              </ListGroup>
              <ListGroup>
                <Setting label="Başlangıçta aç" description="Bilgisayar açılınca başlat"><Switch aria-label="Başlangıçta aç" checked={boot} onChange={setBoot} /></Setting>
                <Setting label="Dil"><div className="kl-w-sm"><Select aria-label="Dil" value={lang} onChange={setLang} options={[{ value: "tr", label: "Türkçe" }, { value: "en", label: "English" }]} /></div></Setting>
              </ListGroup>
            </div>
          </Card>

          <Card>
            <CardHead title="Sekmeler" />
            <div className="kl-stack">
              <Tabs aria-label="Ayarlar" value={view} onChange={setView}
                items={[{ value: "genel", label: "Genel", panelId: "tp" }, { value: "tema", label: "Tema", panelId: "tp" }, { value: "kisa", label: "Kısayol", panelId: "tp" }]} />
              <div id="tp" role="tabpanel">
                {view === "genel" && "Genel ayarlar burada."}
                {view === "tema" && "Tema ve yazı tipi."}
                {view === "kisa" && <>Komut paleti: <Kbd>Ctrl</Kbd> <Kbd>K</Kbd></>}
              </div>
            </div>
          </Card>

          <Card>
            <CardHead title="Yükleme" />
            <div className="kl-stack">
              <Progress label="Yükleniyor" value={prog} />
              <div className="kl-row is-tight">
                <Button size="sm" onClick={() => setProg((p) => Math.max(0, p - 0.2))}>−20</Button>
                <Button size="sm" onClick={() => setProg((p) => Math.min(1, p + 0.2))}>+20</Button>
                <Spinner />
              </div>
              <div className="kl-row is-nowrap"><Skeleton round width={40} height={40} /><div className="kl-stack is-tight kl-grow"><Skeleton width="70%" /><Skeleton width="45%" /></div></div>
            </div>
          </Card>

          <Card>
            <CardHead title="Kişiler" />
            <div className="kl-row">
              <AvatarGroup max={3}><Avatar name="Enes B" /><Avatar name="Ayşe Y" /><Avatar name="Mert K" /><Avatar name="Lale S" /><Avatar name="Can D" /></AvatarGroup>
              <Avatar name="Sena" size="sm" /><Avatar name="Leyla" size="lg" />
            </div>
          </Card>

          <div className="kl-stack" style={{ gridColumn: "1 / -1" }}>
            <Alert tone="ok" title="Yedek alındı">Son yedek 2 dakika önce.</Alert>
            <Alert tone="bad" title="Bağlantı kurulamadı" action={<Button size="sm">Tekrar dene</Button>}>Sunucuya ulaşılamıyor.</Alert>
            <Table columns={columns} rows={rows} rowKey={(r) => r.name} caption="Projeler" />
          </div>

          <Card>
            <CardHead title="Kenar çubuğu" description="Masaüstü (Tauri) gezinmesi" />
            <Sidebar brand={<>NS <em>Design</em></>} active={side} onSelect={setSide} items={[
              { section: "Çalışma alanı" },
              { value: "inbox", label: "Gelen kutusu", icon: <I d={ic.inbox} />, badge: <Badge tone="acc">12</Badge> },
              { value: "projects", label: "Projeler", icon: <I d={ic.folder} /> },
              { section: "Hesap" },
              { value: "settings", label: "Ayarlar", icon: <I d={ic.gear} /> },
            ]} />
          </Card>

          <Card>
            <CardHead title="Alt menü" description="Mobil gezinme (burada sabit)" />
            <TabBar static value={tab} onChange={setTab} items={[
              { value: "home", label: "Ana sayfa", icon: <I d={ic.home} /> },
              { value: "projects", label: "Projeler", icon: <I d={ic.folder} /> },
              { value: "me", label: "Profil", icon: <I d={ic.user} /> },
            ]} />
          </Card>

          <Card>
            <EmptyState icon={<I d={ic.folder} />} title="Henüz proje yok" action={<Button variant="primary" size="sm">Proje oluştur</Button>}>İlk projeni oluşturarak başla.</EmptyState>
          </Card>

          <Card>
            <div className="kl-row is-nowrap">
              <Avatar name="Enes B" />
              <div className="kl-grow"><p className="kl-card-title">Başlıklı kart</p><p className="kl-muted kl-small" style={{ margin: 0 }}>Başlık, açıklama ve işlem düğmeleri.</p></div>
            </div>
            <CardFoot><Button size="sm" variant="ghost">Sonra</Button><Button size="sm" variant="danger" onClick={() => setOpen(true)}>Sil…</Button></CardFoot>
          </Card>

          <div className="kl-stack is-tight" style={{ gridColumn: "1 / -1", marginTop: "var(--kl-space-6)" }}>
            <p className="kl-eyebrow">Yeni</p>
            <h2 className="kl-title">Uygulama ekranları için <em>yeni parçalar</em></h2>
          </div>

          <div className="kl-stats" style={{ gridColumn: "1 / -1" }}>
            <Stat loud label="Aktif kullanıcı" value="2.481" icon={<I d={ic.users} />} trend="up" delta="%12" note="geçen haftaya göre" />
            <Stat label="Gelir" value="₺84,2" unit="bin" icon={<I d={ic.chart} />} trend="up" delta="%4,1" note="bu ay" />
            <Stat label="Ortalama yanıt" value="1,8" unit="sn" icon={<I d={ic.clock} />} trend="down" delta="%9" note="yavaşladı" />
          </div>

          <Card>
            <CardHead title="Yol izi ve sayfalama" />
            <div className="kl-stack">
              <Breadcrumbs items={[{ label: "Projeler", onClick: () => {} }, { label: "zihin", onClick: () => {} }, { label: "Ayarlar" }]} />
              <Pagination page={pageNo} count={12} onChange={setPageNo} />
            </div>
          </Card>

          <Card>
            <CardHead title="Adımlar" />
            <div className="kl-stack">
              <Steps current={step} steps={[{ label: "Hesap", description: "E-posta" }, { label: "Profil" }, { label: "Ekip" }, { label: "Bitti" }]} />
              <div className="kl-row is-end is-tight">
                <Button size="sm" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>Geri</Button>
                <Button size="sm" onClick={() => setStep((s) => Math.min(3, s + 1))}>İleri</Button>
              </div>
            </div>
          </Card>

          <Card>
            <CardHead title="Sayı ve etiket" />
            <div className="kl-stack">
              <Field label="Koltuk" htmlFor="seats"><div className="kl-w-sm"><NumberField id="seats" value={seats} onChange={setSeats} min={1} max={20} /></div></Field>
              <Field label="Etiketler" htmlFor="labels" hint="Enter ya da virgül ekler."><TagInput id="labels" value={labels} onChange={setLabels} /></Field>
            </div>
          </Card>

          <Card>
            <CardHead title="Dosya bırakma" />
            <Dropzone multiple hint="PNG, JPG ya da PDF" onFiles={(f) => toast.show(f.length + " dosya seçildi")} />
          </Card>

          <Card>
            <CardHead title="Etkinlik" />
            <Timeline items={[
              { key: "1", avatar: "Ayşe Y", title: <><b>Ayşe</b> inceleme istedi</>, time: "5 dk önce", children: "Koyu modu da kontrol eder misin?" },
              { key: "2", tone: "ok", icon: <I d={ic.check} />, title: <><b>zihin</b> yayına alındı</>, time: "1 saat önce" },
              { key: "3", tone: "pri", icon: <I d={ic.star} />, title: <><b>Mert</b> proje oluşturdu</>, time: "Dün" },
            ]} />
          </Card>

          <Card>
            <CardHead title="Sık sorulanlar" />
            <Accordion single defaultOpen={["a"]} items={[
              { value: "a", title: "Tauri penceresinde çalışır mı?", content: "Evet, fontlar paketlenir." },
              { value: "b", title: "Koyu mod?", description: "Sistem ya da elle", content: "useTheme() ile." },
            ]} />
          </Card>

          <Card>
            <CardHead title="Çekmece ve komut paleti" />
            <div className="kl-row">
              <Button size="sm" onClick={() => setDrawer(true)}><I d={ic.panel} />Çekmece</Button>
              <Button size="sm" onClick={() => setCmd(true)}><I d={ic.search} />Komutlar</Button>
              <span className="kl-small kl-muted"><Kbd>Ctrl</Kbd> <Kbd>K</Kbd></span>
            </div>
          </Card>

          <div style={{ gridColumn: "1 / -1" }}>
            <CodeBlock title="terminal" code="node ~/.claude/skills/ns-design-skill/scripts/add-to-project.mjs uygulamam" />
          </div>
        </div>
      </div>

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Proje ayrıntısı"
        footer={<><Button size="sm" variant="ghost" onClick={() => setDrawer(false)}>Vazgeç</Button><Button size="sm" variant="primary" onClick={() => { setDrawer(false); toast.show("Kaydedildi", { tone: "ok" }); }}>Kaydet</Button></>}>
        <div className="kl-stack">
          <Field label="Ad" htmlFor="dn"><Input id="dn" defaultValue="zihin" /></Field>
          <ListGroup><Setting label="Herkese açık"><Switch aria-label="Herkese açık" checked={boot} onChange={setBoot} /></Setting></ListGroup>
        </div>
      </Drawer>

      <CommandPalette open={cmd} onOpenChange={setCmd} items={[
        { id: "new", group: "İşlemler", label: "Yeni proje", icon: <I d={ic.plus} />, keywords: "ekle oluştur", onSelect: () => toast.show("Yeni proje") },
        { id: "theme", group: "İşlemler", label: "Temayı değiştir", icon: <I d={ic.moon} />, keywords: "koyu açık dark light", onSelect: toggle },
        { id: "drawer", group: "Sayfalar", label: "Proje ayrıntısı", icon: <I d={ic.panel} />, onSelect: () => setDrawer(true) },
      ]} />

      <Modal open={open} onClose={() => setOpen(false)} title="Proje silinsin mi?"
        actions={<>
          <Button size="sm" onClick={() => setOpen(false)}>Vazgeç</Button>
          <Button size="sm" variant="danger" onClick={() => { setOpen(false); toast.show("Proje silindi", { tone: "bad" }); }}>Sil</Button>
        </>}>
        <p className="kl-muted" style={{ margin: 0 }}>Bu işlem geri alınamaz.</p>
      </Modal>
    </>
  );
}
