// Self-contained Stillwater print view for public builds without the private SDK.
// Article text, URLs and code arrive as JSON data and are never evaluated.
#let post = json("post.json")
#let technical = post.theme == "technical"
#let study = post.theme == "academic"
#let palette = (
  literary: (rgb("98452c"), 11.6pt, 27mm, 0.92em),
  technical: (rgb("195ba6"), 10.6pt, 21mm, 0.76em),
  academic: (rgb("166358"), 11pt, 24mm, 0.8em),
).at(post.theme)
#let (tone, size, margin, gap) = palette
#let sans = ("DejaVu Sans", "Noto Sans CJK SC")
#let serif = ("Libertinus Serif", "Noto Serif CJK SC")
#let quiet = rgb("596469")
#let hairline = 0.45pt + rgb("cfd6d8")
#set document(title: post.title, author: post.author)
#set page(
  paper: "a4", margin: (x: margin, y: 24mm),
  header: [
    #set text(font: sans, size: 8.5pt, fill: quiet)
    #text(fill: tone, weight: "bold")[Stillwater] #h(1fr) #post.title
    #v(4pt)
    #line(length: 100%, stroke: hairline)
  ],
  footer: [
    #line(length: 100%, stroke: hairline)
    #v(4pt)
    #set text(font: sans, size: 8.5pt, fill: quiet)
    #post.author #h(1fr) #context counter(page).display("1 / 1", both: true)
  ],
)
#set text(font: if technical { sans } else { serif }, size: size, lang: "zh", fill: rgb("202b30"))
#set par(leading: gap, spacing: gap + 0.12em, justify: not technical)
#show link: set text(fill: tone)
#show heading: set text(fill: tone)
#show heading: set block(above: 1.6em, below: 0.7em, sticky: true)
#show heading.where(level: 2): set text(size: 1.36em)
#show heading.where(level: 3): set text(size: 1.14em)
#show raw: set text(font: ("DejaVu Sans Mono", "Noto Sans CJK SC"), size: 8.8pt)
#show raw.where(block: true): it => block(
  width: 100%, fill: rgb("f0f5f9"), radius: 3pt, inset: 10pt,
  breakable: it.text.split("\n").len() > 24,
  { set par(leading: 0.55em, justify: false); it },
)
#show table: set text(size: 9.5pt)
#set table(inset: 5pt, stroke: hairline, fill: (x, y) => if y == 0 { rgb("eaf2f1") })

#let render(nodes) = {
  for n in nodes {
    let kind = n.type
    let nested() = render(n.at("children", default: ()))
    if kind == "paragraph" { nested(); parbreak() }
    else if kind == "heading" {
      let prefix = n.at("section", default: "")
      heading(level: n.depth, prefix + nested())
    } else if kind in ("text", "html", "inlineHtml") { n.value }
    else if kind == "break" { linebreak() }
    else if kind == "strong" { strong(nested()) }
    else if kind == "emphasis" { emph(nested()) }
    else if kind == "strike" { strike(nested()) }
    else if kind == "inlineCode" { raw(n.value) }
    else if kind == "code" { raw(n.value, block: true, lang: n.at("lang", default: none)) }
    else if kind == "thematicBreak" { align(center, line(length: 18%, stroke: hairline)) }
    else if kind == "link" {
      if n.href.starts-with(regex("^(https?://|mailto:)")) { link(n.href, nested()) }
      else { nested() }
    } else if kind == "image" {
      if n.src == "" { text(fill: quiet, n.alt) }
      else { align(center, image(n.src, width: 91%, height: auto, alt: n.alt)) }
    } else if kind in ("blockquote", "callout") {
      block(width: 100%, inset: (x: 12pt, y: 5pt), stroke: (left: 1.5pt + tone), {
        set text(fill: quiet)
        if kind == "callout" { strong(n.title); linebreak() }
        nested()
      })
    } else if kind == "list" {
      let items = n.items.map(i => {
        if "checked" in i { if i.checked { [✓ ] } else { [□ ] } }
        render(i.children)
      })
      let tight = not n.at("loose", default: false)
      if n.ordered { enum(..items, start: n.at("start", default: 1), tight: tight) }
      else { list(..items, tight: tight) }
    } else if kind == "table" {
      let cells = n.rows.map(row => row.map(c => render(c.children))).flatten()
      table(columns: n.header.len(),
        align: n.align.map(a => if a == "right" { right } else if a == "center" { center } else { left }),
        table.header(..n.header.map(c => strong(render(c.children)))), ..cells)
    } else if kind == "footnoteReference" { super(str(n.number)) }
    else if kind == "footnotes" {
      heading(level: 2, [注释])
      for note in n.items { super(str(note.number)); h(0.5em); render(note.children) }
    } else if kind == "inlineComponent" and n.name == "SummaryMath" {
      import "@preview/mitex:0.2.7": mitex
      mitex(n.properties.latex, block: n.properties.mode == "display")
    } else { nested() }
  }
}
#block(sticky: true, below: 1.25em, width: 100%,
  align(if study { center } else { left }, text(size: if technical { 17.5pt } else { 23pt }, weight: "bold", post.title)))
#render(post.nodes)
