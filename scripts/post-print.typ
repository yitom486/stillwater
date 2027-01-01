// Self-contained Stillwater print view for public builds without the private SDK.
// Article text, URLs and code arrive as JSON data and are never evaluated.
#let bindings = json("post.json")
#let post = bindings.document
#assert(post.version == 1 and post.type == "document", message: "Unsupported Folio document")
#let theme = post.meta.theme
#let technical = theme == "technical"
#let study = theme == "academic"
#let palette = (
  literary: (rgb("98452c"), 11.6pt, 27mm, 0.92em),
  technical: (rgb("195ba6"), 10.6pt, 21mm, 0.76em),
  academic: (rgb("166358"), 11pt, 24mm, 0.8em),
).at(theme)
#let (tone, size, margin, gap) = palette
#let sans = ("DejaVu Sans", "Noto Sans CJK SC")
#let serif = ("Libertinus Serif", "Noto Serif CJK SC")
#let quiet = rgb("596469")
#let hairline = 0.45pt + rgb("cfd6d8")
#set document(title: post.title, author: post.meta.author)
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
    #post.meta.author #h(1fr) #context counter(page).display("1 / 1", both: true)
  ],
)
#set text(font: if technical { sans } else { serif }, size: size, lang: "zh", fill: rgb("202b30"))
#set text(cjk-latin-spacing: auto, overhang: true, costs: (widow: 100%, orphan: 100%, runt: 180%))
#set par(leading: gap, spacing: gap + 0.12em, justify: not technical, linebreaks: "optimized")
#show raw: set text(cjk-latin-spacing: none, overhang: false)
#show link: set text(fill: tone)
#show heading: set text(fill: tone)
#show heading: set block(above: 1.6em, below: 0.7em, sticky: true)
#show heading.where(level: 2): set text(size: 1.36em)
#show heading.where(level: 3): set text(size: 1.14em)
#show raw: set text(font: ("DejaVu Sans Mono", "Noto Sans CJK SC"), size: 8.8pt)
#show raw.where(block: true): it => context {
  let body = { set par(leading: 0.55em, justify: false); it }
  let split = it.text.split("\n").len() > bindings.print.codeKeepLines or measure(body, width: 140mm).height > 90mm
  block(width: 100%, fill: rgb("f0f5f9"), radius: 3pt, inset: 10pt, breakable: split, body)
}
#show table: set text(size: 9.5pt)
#set table(inset: 5pt, stroke: hairline, fill: (x, y) => if y == 0 { rgb("eaf2f1") })

#let target(n, body) = if "id" in n { [#body#label(bindings.anchors.at(n.id))] } else { body }
#let render(nodes, top: false) = {
  let previous = none
  for (idx, n) in nodes.enumerate() {
    let kind = n.type
    let nested() = render(n.at("children", default: ()))
    if kind == "paragraph" {
      if "id" in n { target(n, block(width: 100%, breakable: false, text(size: 0.92em, nested()))) }
      else if n.at("align", default: "") == "center" { align(center, nested()) }
      else if idx + 1 < nodes.len() and nodes.at(idx+1).type in ("code","list") and n.children.len() > 0 and n.children.last().at("value", default: "").ends-with(regex("[:：]\\s*$")) {
        block(sticky: true, width: 100%, nested())
      }
      else {
        if top and study and previous == "paragraph" { h(2em) }
        nested()
        parbreak()
      }
    } else if kind == "heading" {
      let prefix = bindings.sections.at(n.id, default: "")
      target(n, heading(level: n.level, {
        if prefix != "" { text(fill: tone, prefix); h(0.6em) }
        nested()
      }))
    } else if kind == "text" {
      show regex("——|……"): it => box(it)
      n.value
    }
    else if kind == "break" { if n.hard { linebreak() } else { " " } }
    else if kind == "strong" { strong(nested()) }
    else if kind == "emphasis" { emph(nested()) }
    else if kind == "strike" { strike(nested()) }
    else if kind == "inlineCode" { raw(n.value) }
    else if kind == "code" {
      let chart = if lower(n.language) == "mermaid" { bindings.print.diagrams.at(n.value, default: none) }
      if chart == none { raw(n.value, block: true, lang: n.language) }
      else { align(center, image(chart.src, width: chart.width * 1%, alt: "Mermaid 图表")) }
    }
    else if kind == "rule" { align(center, line(length: 18%, stroke: hairline)) }
    else if kind == "link" {
      let url = bindings.links.at(n.href)
      if "role" in n and n.href.starts-with("#") { link(label(bindings.anchors.at(n.href.slice(1))), nested()) }
      else if url.starts-with(regex("^(https?://|mailto:)")) { link(url, nested()) }
      else { nested() }
    } else if kind in ("image", "figure") {
      let src = bindings.images.at(n.src)
      let art = if src == "" { text(fill: quiet, n.alt) }
        else { image(src, width: if kind == "image" { 1.2em } else { 100% }, alt: n.alt) }
      if kind == "image" { art }
      else {
        target(n, align(center, block(width: if n.children.len() == 0 { 91% } else { 80% }, breakable: false, {
          art
          if n.children.len() > 0 {
            v(5pt)
            set par(leading: 0.55em, justify: false)
            text(font: sans, size: 9pt, fill: quiet, nested())
          }
        })))
      }
    } else if kind == "quote" {
      block(width: 100%, inset: (x: 12pt, y: 5pt), stroke: (left: 1.5pt + tone), {
        set text(fill: quiet)
        nested()
      })
    } else if kind == "list" {
      let items = n.children.map(i => {
        if "checked" in i { if i.checked { [✓ ] } else { [□ ] } }
        render(i.children)
      })
      if n.start == none { list(..items, tight: n.tight) }
      else { enum(..items, start: n.start, tight: n.tight) }
    } else if kind == "table" {
      let cells = n.children.slice(1).map(row => row.children.map(c => render(c.children))).flatten()
      if "number" in n { block(sticky: true, align(center, "表 " + str(n.number))) }
      target(n, table(columns: n.align.len(),
        align: n.align.map(a => if a == "right" { right } else if a == "center" { center } else { left }),
        table.header(..n.children.first().children.map(c => strong(render(c.children)))), ..cells))
    } else if kind == "noteRef" { super(str(n.number)) }
    else if kind == "notes" {
      heading(level: 2, [注释])
      for note in n.children { super(str(note.number)); h(0.5em); render(note.children) }
    } else if kind == "math" {
      import "@preview/mitex:0.2.7": mitex
      let formula = mitex(n.value, block: true)
      if "number" in n {
        target(n, grid(columns: (1fr, auto, 1fr), align: (left+horizon, center+horizon, right+horizon),
          [], formula, text(size: 0.91em, fill: quiet, "（" + str(n.number) + "）")))
      } else { formula }
    } else if kind == "inlineMath" {
      import "@preview/mitex:0.2.7": mitex
      mitex(n.value, block: n.display)
    } else { panic("Unknown Folio node: " + kind) }
    previous = kind
  }
}
#block(sticky: true, below: 1.25em, width: 100%,
  align(if study { center } else { left }, text(size: if technical { 17.5pt } else { 23pt }, weight: "bold", post.title)))
#render(post.children, top: true)
