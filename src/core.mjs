export const STEPS = [
  { id: "brief", label: "テーマ確認" },
  { id: "draft", label: "Claude下書き" },
  { id: "image", label: "画像制作" },
  { id: "review", label: "内容確認" },
  { id: "handoff", label: "Muse受け渡し" }
];

export const SAMPLE_THEME = "オフィスに季節の花を飾ると、会話と気持ちの余白が生まれることを伝える";

export function createDraft(theme) {
  const cleanTheme = String(theme || "").trim();
  if (!cleanTheme) throw new Error("投稿テーマを入力してください。");
  return {
    structure: [
      "1枚目：日常に花が入る瞬間を、短い問いかけで見せる",
      "2枚目：空間と会話に起きる小さな変化を伝える",
      "3枚目：季節の花を取り入れる具体的な方法を示す",
      "4枚目：HANAToの法人向け提案へ自然につなげる"
    ].join("\n"),
    caption: `花は、空間を飾るだけのものではありません。\n\n${cleanTheme}。忙しい日の視線がふっと止まり、そこから小さな会話が始まります。\n\nHANAToは、働く場所に合わせた季節の花をご提案します。いつもの景色に、次の季節を迎えませんか。`,
    hashtags: "#HANATo #hanatokg #季節の花 #オフィスフラワー #法人向け花サービス #花のある暮らし",
    imagePrompt: `Editorial floral still life for HANATo, inspired by: ${cleanTheme}. Japanese contemporary composition, seasonal flowers, clean natural daylight, deep leaf-green background, porcelain white surface, generous negative space, premium but approachable, vertical 4:5, no text, no logo.`,
    altText: "深い緑の背景に季節の花を生けた、余白のある縦長のビジュアル"
  };
}

export function createProject(theme, now = new Date()) {
  const draft = createDraft(theme);
  return {
    id: `post-${now.getTime()}`,
    theme: String(theme).trim(),
    title: String(theme).trim().slice(0, 28),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    status: "review",
    currentStep: 3,
    approved: false,
    imageVersion: 1,
    imageUrl: createPosterDataUrl(String(theme), 1),
    draft,
    messages: [
      { role: "user", text: String(theme).trim() },
      { role: "assistant", text: "投稿の構成・本文・画像指示を下書きしました。右側で編集して、画像と一緒に確認してください。" }
    ],
    handoff: null
  };
}

export function regenerateImage(project) {
  const version = Number(project.imageVersion || 0) + 1;
  return {
    ...project,
    imageVersion: version,
    imageUrl: createPosterDataUrl(project.draft.imagePrompt, version),
    approved: false,
    status: "review",
    currentStep: 3,
    updatedAt: new Date().toISOString(),
    messages: [...project.messages, { role: "assistant", text: `画像案 ${version} を生成しました（ローカルモック）。` }]
  };
}

export function approveProject(project) {
  if (!project?.draft?.caption?.trim()) throw new Error("本文が空です。承認前に入力してください。");
  if (!project?.imageUrl) throw new Error("承認する画像がありません。");
  const approvedAt = new Date().toISOString();
  return {
    ...project,
    approved: true,
    approvedAt,
    status: "ready",
    currentStep: 4,
    updatedAt: approvedAt,
    handoff: createHandoffBundle(project, approvedAt),
    messages: [...project.messages, { role: "assistant", text: "明示承認を記録しました。Muse用パッケージを書き出せます。Instagramへの実投稿は行っていません。" }]
  };
}

export function createHandoffBundle(project, approvedAt = project.approvedAt) {
  return {
    schema: "hanato-muse-handoff/v1",
    projectId: project.id,
    account: "@hanato.kg",
    approvedAt: approvedAt || null,
    publishMode: "manual-only",
    caption: project.draft.caption,
    hashtags: project.draft.hashtags,
    altText: project.draft.altText,
    imagePrompt: project.draft.imagePrompt,
    image: {
      kind: "local-mock-data-url",
      version: project.imageVersion,
      dataUrl: project.imageUrl,
      note: "本番では生成済み画像ファイルのパスまたはDrive共有URLへ差し替える"
    },
    safeguards: {
      instagramPublished: false,
      credentialsIncluded: false,
      paidApiUsed: false
    }
  };
}

export function updateDraft(project, field, value) {
  if (!project?.draft || !(field in project.draft)) return project;
  return {
    ...project,
    draft: { ...project.draft, [field]: value },
    approved: false,
    handoff: null,
    status: "review",
    currentStep: 3,
    updatedAt: new Date().toISOString()
  };
}

export function formatDate(value, locale = "ja-JP") {
  return new Intl.DateTimeFormat(locale, { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function createPosterDataUrl(source, version = 1) {
  const palette = [
    ["#153f35", "#f05f83", "#e9cc52"],
    ["#283b64", "#f1a94e", "#f4d7e2"],
    ["#3f2342", "#d7ef7d", "#e86e9a"]
  ][version % 3];
  const escaped = escapeXml(String(source).slice(0, 72));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" role="img" aria-label="HANATo image mock">
    <rect width="1080" height="1350" fill="${palette[0]}"/>
    <circle cx="830" cy="280" r="310" fill="${palette[2]}" opacity=".16"/>
    <path d="M540 1120 C500 850 620 660 570 330" fill="none" stroke="#dbe7d0" stroke-width="18" stroke-linecap="round"/>
    <g fill="${palette[1]}"><ellipse cx="520" cy="345" rx="96" ry="176" transform="rotate(-34 520 345)"/><ellipse cx="630" cy="350" rx="96" ry="176" transform="rotate(36 630 350)"/><ellipse cx="575" cy="270" rx="96" ry="176"/><ellipse cx="575" cy="430" rx="96" ry="176"/></g>
    <circle cx="575" cy="350" r="62" fill="${palette[2]}"/>
    <g fill="#cce1c7"><ellipse cx="470" cy="680" rx="72" ry="150" transform="rotate(-48 470 680)"/><ellipse cx="660" cy="790" rx="68" ry="145" transform="rotate(52 660 790)"/></g>
    <text x="72" y="112" fill="#f7f8f4" font-family="Arial, sans-serif" font-size="32" letter-spacing="8">HANATo</text>
    <text x="72" y="1230" fill="#f7f8f4" font-family="Arial, sans-serif" font-size="24" opacity=".72">LOCAL IMAGE MOCK · ${version}</text>
    <title>${escaped}</title>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(value) {
  return value.replace(/[<>&'\"]/g, character => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[character]);
}
