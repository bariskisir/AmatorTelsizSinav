import json
import os
import re
import fitz

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT_DIR, "src", "data")
DIAGRAM_DIR = os.path.join(ROOT_DIR, "public", "diagrams")
PDF_DIR = os.path.join(ROOT_DIR, "public", "pdf")

PDF_SOURCES = [
    ("operating", "A-B-Sinifi-Isletme-Soru-Bankasi.pdf", 151),
    ("technical", "A-B-Sinifi-Teknik-Soru-Bankasi.pdf", 172),
    ("regulations", "A-B-Sinifi-Ulusal-ve-Uluslararasi-Duzenlenmeler-Soru-Bankasi.pdf", 67),
]

CHAR_REPLACEMENTS = {
    "\u0120": "\u0130",
    "\u0121": "\u015e",
    "\u0122": "\u015f",
    "\u201f": "\u2019",
    "\u201e": "\u2018",
    "\u0440": "p",
    "\u0492": "F",
    "\u2017": "=",
    "\u2126": "\u03a9",
    "\u00b5": "\u03bc",
}

SUPERSCRIPT_MAP = str.maketrans("0123456789+-", "\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079\u207a\u207b")
SUBSCRIPT_MAP = str.maketrans("0123456789ps", "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089\u209a\u209b")

PURE_TEXT_TECHNICAL = {106, 119}
OPTION_DIAGRAM_TECHNICAL = {73, 75, 76, 115}


def fix_encoding(text):
    for bad, good in CHAR_REPLACEMENTS.items():
        text = text.replace(bad, good)
    return text


def normalize_spaces(text):
    text = fix_encoding(text)
    text = text.replace("\u00a0", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{2,}", "\n", text)
    return text.strip()


def find_question_boxes(page):
    drawings = page.get_drawings()
    hlines = []
    for d in drawings:
        r = d["rect"]
        if r.width > 400 and r.height < 3 and 40 < r.y0 < 805:
            hlines.append((round(r.y0, 1), r.x0, r.x1))
    hlines.sort()
    ys = []
    for y, x0, x1 in hlines:
        if not ys or y - ys[-1][0] > 4:
            ys.append((y, x0, x1))
    boxes = []
    for i in range(len(ys) - 1):
        y0, x0, x1 = ys[i]
        y1 = ys[i + 1][0]
        if y1 - y0 < 25:
            continue
        box = fitz.Rect(x0, y0, x1, y1)
        txt = page.get_text("text", clip=box).strip()
        m = re.search(r"(?m)^\s*(\d{1,3})\)", txt)
        if m:
            boxes.append((int(m.group(1)), box))
    return boxes


def parse_answer_key(doc):
    answers = {}
    for page in doc:
        txt = page.get_text("text")
        if "CEVAP ANAHTARI" in txt:
            _, after = txt.split("CEVAP ANAHTARI", 1)
            for num_str, letter in re.findall(r"\b(\d{1,3})\s+([ABCD])\b", after):
                answers[int(num_str)] = letter.lower()
    return answers


def split_inline_option_span(span):
    text = span["text"]
    matches = list(re.finditer(r"(?:^|\s{2,})([abcd]\))", text))
    if len(matches) <= 1:
        single_mid = re.search(r"\s{2,}([abcd]\))", text)
        if not single_mid:
            return [span]
        matches = [m for m in re.finditer(r"(?:^|\s{2,})([abcd]\))", text)]

    if not matches:
        return [span]

    width = max(1.0, span["x1"] - span["x0"])
    total_len = max(1, len(text))
    cut_points = []
    for m in matches:
        start = m.start(1)
        if start > 0:
            cut_points.append(start)
    if not cut_points:
        return [span]

    indices = [0] + cut_points + [len(text)]
    pieces = []
    for i in range(len(indices) - 1):
        s_idx, e_idx = indices[i], indices[i + 1]
        sub = text[s_idx:e_idx]
        if not sub.strip():
            continue
        sub_x0 = span["x0"] + width * (s_idx / total_len)
        sub_x1 = span["x0"] + width * (e_idx / total_len)
        pieces.append({
            "text": sub.strip() if i > 0 else sub,
            "x0": sub_x0,
            "x1": sub_x1,
            "y0": span["y0"],
            "y1": span["y1"],
            "yc": span["yc"],
            "size": span["size"],
        })
    return pieces if pieces else [span]


def extract_formatted_lines(page, clip_rect, exclude_rect=None):
    data = page.get_text("dict", clip=clip_rect)
    raw_spans = []
    for block in data.get("blocks", []):
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            for span in line.get("spans", []):
                text = span.get("text", "")
                if not text or not text.strip():
                    continue
                bbox = fitz.Rect(span["bbox"])
                if exclude_rect is not None and exclude_rect.intersects(bbox):
                    continue
                base_span = {
                    "text": fix_encoding(text),
                    "x0": bbox.x0,
                    "y0": bbox.y0,
                    "x1": bbox.x1,
                    "y1": bbox.y1,
                    "yc": (bbox.y0 + bbox.y1) / 2.0,
                    "size": span.get("size", 11.0),
                }
                raw_spans.extend(split_inline_option_span(base_span))

    if not raw_spans:
        return []

    raw_spans.sort(key=lambda s: (round(s["yc"] / 4.0), s["x0"]))
    lines = []
    for sp in raw_spans:
        placed = False
        for ln in lines:
            if abs(sp["yc"] - ln["yc"]) <= 6.5:
                ln["spans"].append(sp)
                base_spans = [x for x in ln["spans"] if x["size"] >= 9.5]
                if base_spans:
                    ln["yc"] = sum(x["yc"] for x in base_spans) / len(base_spans)
                placed = True
                break
        if not placed:
            lines.append({"yc": sp["yc"], "spans": [sp]})

    lines.sort(key=lambda ln: ln["yc"])
    result = []
    for ln in lines:
        spans = sorted(ln["spans"], key=lambda s: s["x0"])
        base_sizes = [s["size"] for s in spans if s["size"] >= 9.5]
        base_size = max(base_sizes) if base_sizes else max(s["size"] for s in spans)
        base_yc = sum(s["yc"] for s in spans if s["size"] >= base_size - 1.0) / max(
            1, sum(1 for s in spans if s["size"] >= base_size - 1.0)
        )
        formatted = []
        for sp in spans:
            t = sp["text"]
            if sp["size"] < base_size - 1.8:
                stripped = t.strip()
                if sp["yc"] < base_yc - 1.5 and all(ch in "0123456789+-" for ch in stripped):
                    t = stripped.translate(SUPERSCRIPT_MAP)
                elif sp["yc"] > base_yc + 1.5 and all(ch in "0123456789ps" for ch in stripped):
                    t = stripped.translate(SUBSCRIPT_MAP)
            formatted.append({
                "text": t,
                "x0": sp["x0"],
                "x1": sp["x1"],
                "y0": sp["y0"],
                "y1": sp["y1"],
            })
        result.append({"yc": ln["yc"], "spans": formatted})
    return result


def join_spans_text(spans):
    if not spans:
        return ""
    parts = [spans[0]["text"]]
    for i in range(1, len(spans)):
        gap = spans[i]["x0"] - spans[i - 1]["x1"]
        prev_txt = parts[-1]
        cur_txt = spans[i]["text"]
        if gap > 2.2 and not prev_txt.endswith(" ") and not cur_txt.startswith(" "):
            parts.append(" ")
        parts.append(cur_txt)
    return normalize_spaces("".join(parts))


def parse_text_and_options(lines, qnum):
    option_markers = []
    for li, ln in enumerate(lines):
        for si, sp in enumerate(ln["spans"]):
            t = sp["text"].strip()
            m = re.match(r"^([abcd])\)(.*)$", t)
            if m:
                option_markers.append((li, si, m.group(1), sp["x0"], ln["yc"]))

    if not option_markers:
        raise ValueError(f"No option markers found for question {qnum}")

    first_opt_li = min(m[0] for m in option_markers)
    prompt_lines = []
    for li in range(first_opt_li):
        line_text = join_spans_text(lines[li]["spans"])
        if line_text:
            prompt_lines.append(line_text)
    prompt_text = normalize_spaces(" ".join(prompt_lines))
    prompt_text = re.sub(r"^\d{1,3}\)\s*", "", prompt_text).strip()

    opt_lines = lines[first_opt_li:]
    opt_items = []
    for li, ln in enumerate(opt_lines):
        row_markers = []
        for si, sp in enumerate(ln["spans"]):
            t = sp["text"].strip()
            m = re.match(r"^([abcd])\)(.*)$", t)
            if m:
                row_markers.append((si, m.group(1), sp["x0"]))
        if row_markers:
            for idx, (si, key, x0) in enumerate(row_markers):
                next_si = row_markers[idx + 1][0] if idx + 1 < len(row_markers) else len(ln["spans"])
                seg_spans = ln["spans"][si:next_si]
                raw_seg = join_spans_text(seg_spans)
                seg_clean = re.sub(r"^[abcd]\)\s*", "", raw_seg).strip()
                opt_items.append({
                    "key": key,
                    "x0": x0,
                    "row": li,
                    "parts": [seg_clean] if seg_clean else [],
                })
        else:
            if not opt_items:
                continue
            prev_row_items = [item for item in opt_items if item["row"] == max(x["row"] for x in opt_items)]
            if len(prev_row_items) == 1:
                extra = join_spans_text(ln["spans"])
                if extra:
                    prev_row_items[0]["parts"].append(extra)
            else:
                sorted_cols = sorted(prev_row_items, key=lambda x: x["x0"])
                col_buckets = {c["key"]: [] for c in sorted_cols}
                for sp in ln["spans"]:
                    best_col = sorted_cols[0]
                    for col in sorted_cols:
                        if sp["x0"] >= col["x0"] - 18:
                            best_col = col
                    col_buckets[best_col["key"]].append(sp)
                for col in sorted_cols:
                    if col_buckets[col["key"]]:
                        extra = join_spans_text(col_buckets[col["key"]])
                        if extra:
                            col["parts"].append(extra)

    by_key = {}
    for item in opt_items:
        joined = normalize_spaces(" ".join(item["parts"]))
        if item["key"] in by_key:
            by_key[item["key"]] = normalize_spaces(by_key[item["key"]] + " " + joined)
        else:
            by_key[item["key"]] = joined

    options = []
    for k in ("a", "b", "c", "d"):
        options.append({"key": k, "text": by_key.get(k, "")})
    return prompt_text, options


def render_tight_crop(page, clip_rect, output_path, dpi=220, pad_px=14):
    pix = page.get_pixmap(clip=clip_rect, dpi=dpi, alpha=False)
    w, h = pix.width, pix.height
    samples = pix.samples
    stride = pix.n

    min_x, min_y = w, h
    max_x, max_y = -1, -1
    for y in range(h):
        row_offset = y * w * stride
        for x in range(w):
            idx = row_offset + x * stride
            if samples[idx] < 245 or samples[idx + 1] < 245 or samples[idx + 2] < 245:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y

    if max_x < min_x or max_y < min_y:
        pix.save(output_path)
        return

    scale = 72.0 / dpi
    x0 = max(clip_rect.x0, clip_rect.x0 + (min_x - pad_px) * scale)
    y0 = max(clip_rect.y0, clip_rect.y0 + (min_y - pad_px) * scale)
    x1 = min(clip_rect.x1, clip_rect.x0 + (max_x + 1 + pad_px) * scale)
    y1 = min(clip_rect.y1, clip_rect.y0 + (max_y + 1 + pad_px) * scale)
    tight_rect = fitz.Rect(x0, y0, x1, y1)
    tight_pix = page.get_pixmap(clip=tight_rect, dpi=dpi, alpha=False)
    tight_pix.save(output_path)


def find_prompt_bottom(page, box, qy, uy0):
    data = page.get_text("dict", clip=fitz.Rect(box.x0 + 4, qy - 2, box.x1 - 4, uy0 + 2))
    body_lines = []
    for block in data.get("blocks", []):
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            spans = [s for s in line.get("spans", []) if s.get("text", "").strip()]
            if not spans:
                continue
            min_x = min(s["bbox"][0] for s in spans)
            max_size = max(s.get("size", 0) for s in spans)
            y0 = min(s["bbox"][1] for s in spans)
            y1 = max(s["bbox"][3] for s in spans)
            if min_x < box.x0 + 55 and max_size >= 10.5:
                body_lines.append((y0, y1))
    body_lines.sort()
    prompt_bottom = qy + 14.0
    prev_y1 = qy + 14.0
    for y0, y1 in body_lines:
        if y0 - prev_y1 > 16.0:
            break
        prompt_bottom = max(prompt_bottom, y1)
        prev_y1 = prompt_bottom
    return prompt_bottom


def extract_technical_diagrams(page, box, qnum, drawings):
    inner = fitz.Rect(box.x0 + 6, box.y0 + 4, box.x1 - 6, box.y1 - 4)
    ds = [d for d in drawings if inner.contains(d["rect"]) and (d["rect"].width > 0.8 or d["rect"].height > 0.8)]
    if not ds or qnum in PURE_TEXT_TECHNICAL:
        return None, {}, None

    words = page.get_text("words", clip=box)
    q_words = [w for w in words if w[4] == f"{qnum})"]
    a_words = [w for w in words if w[4] == "a)"]
    if not q_words or not a_words:
        return None, {}, None

    qy = min(w[1] for w in q_words)
    ay = min(w[1] for w in a_words)

    uy0 = min(d["rect"].y0 for d in ds)
    uy1 = max(d["rect"].y1 for d in ds)

    if qnum in OPTION_DIAGRAM_TECHNICAL:
        opt_xs = {}
        for letter in ("a", "b", "c", "d"):
            matches = [w for w in words if w[4] == f"{letter})" and abs(w[1] - ay) < 12]
            if matches:
                opt_xs[letter] = (matches[0][0] + matches[0][2]) / 2.0
        centers = [opt_xs["a"], opt_xs["b"], opt_xs["c"], opt_xs["d"]]
        bounds = [
            box.x0 + 5,
            (centers[0] + centers[1]) / 2.0,
            (centers[1] + centers[2]) / 2.0,
            (centers[2] + centers[3]) / 2.0,
            box.x1 - 5,
        ]
        prompt_bottom = find_prompt_bottom(page, box, qy, uy0)
        diag_top = prompt_bottom + 2.0
        diag_bottom = ay - 3.0
        option_images = {}
        for idx, letter in enumerate(("a", "b", "c", "d")):
            crop = fitz.Rect(bounds[idx], diag_top, bounds[idx + 1], diag_bottom)
            filename = f"tech-q{qnum:03d}-{letter}.png"
            render_tight_crop(page, crop, os.path.join(DIAGRAM_DIR, filename))
            option_images[letter] = f"/diagrams/{filename}"
        exclude_rect = fitz.Rect(box.x0 + 4, diag_top, box.x1 - 4, diag_bottom)
        return None, option_images, exclude_rect

    if uy1 < qy + 5:
        crop = fitz.Rect(box.x0 + 6, box.y0 + 3, box.x1 - 6, qy - 3)
    else:
        if qnum == 89:
            diag_top = 650.0
        elif qnum == 33:
            diag_top = 562.0
        else:
            prompt_bottom = find_prompt_bottom(page, box, qy, uy0)
            diag_top = prompt_bottom + 2.0
        diag_bottom = ay - 4.0
        crop = fitz.Rect(box.x0 + 6, diag_top, box.x1 - 6, diag_bottom)

    filename = f"tech-q{qnum:03d}.png"
    render_tight_crop(page, crop, os.path.join(DIAGRAM_DIR, filename))
    exclude_rect = fitz.Rect(box.x0 + 4, crop.y0, box.x1 - 4, crop.y1)
    return f"/diagrams/{filename}", {}, exclude_rect


def apply_technical_overrides(qnum, prompt, options):
    if qnum == 89:
        prompt = "Şekilde görülen devrede C1 / C2 = 1 / 2 ve Ceş = 9 / 10 \u03bcF olduğuna göre, C1 ve C2'yi bulunuz."
    elif qnum == 106:
        options = [
            {"key": "a", "text": "(Ac)\u00b2 / 2R"},
            {"key": "b", "text": "(Ac)\u00b2 / 4R"},
            {"key": "c", "text": "Ac / 2R\u00b2"},
            {"key": "d", "text": "Ac(rms) / R"},
        ]
    elif qnum == 119:
        options = [
            {"key": "a", "text": "3\u00d710\u2076 / f"},
            {"key": "b", "text": "3\u00d710\u2078 / f"},
            {"key": "c", "text": "3\u00d710\u00b9\u2070 / f"},
            {"key": "d", "text": "3\u00d710\u2075 / f"},
        ]
    elif qnum == 126:
        options = [
            {"key": "a", "text": "PNP, NPN, FET, MOSFET"},
            {"key": "b", "text": "NPN, PNP, FET, MOSFET"},
            {"key": "c", "text": "NPN, PNP, MOSFET, FET"},
            {"key": "d", "text": "NPN, FET, MOSFET, PNP"},
        ]
    return prompt, options


def extract_category(category, pdf_filename, expected_count):
    pdf_path = os.path.join(PDF_DIR, pdf_filename)
    doc = fitz.open(pdf_path)
    answer_key = parse_answer_key(doc)
    if len(answer_key) != expected_count:
        raise RuntimeError(f"{category}: expected {expected_count} answers, got {len(answer_key)}")

    questions = []
    seen = set()
    for pno in range(len(doc)):
        page = doc[pno]
        drawings = page.get_drawings()
        for qnum, box in find_question_boxes(page):
            if qnum in seen:
                continue
            seen.add(qnum)

            image_path = None
            option_images = {}
            exclude_rect = None
            if category == "technical":
                image_path, option_images, exclude_rect = extract_technical_diagrams(
                    page, box, qnum, drawings
                )

            lines = extract_formatted_lines(page, box, exclude_rect=exclude_rect)
            prompt, options = parse_text_and_options(lines, qnum)

            if category == "technical":
                prompt, options = apply_technical_overrides(qnum, prompt, options)
                if option_images:
                    for opt in options:
                        opt["text"] = ""
                        opt["image"] = option_images[opt["key"]]

            if qnum not in answer_key:
                raise RuntimeError(f"{category} Q{qnum} missing answer key")

            entry = {
                "id": f"{category}-{qnum:03d}",
                "number": qnum,
                "category": category,
                "prompt": prompt,
                "options": options,
                "correctOption": answer_key[qnum],
            }
            if image_path:
                entry["image"] = image_path
            questions.append(entry)

    questions.sort(key=lambda item: item["number"])
    if len(questions) != expected_count:
        missing = sorted(set(range(1, expected_count + 1)) - seen)
        raise RuntimeError(f"{category}: expected {expected_count} questions, got {len(questions)}, missing={missing}")

    return questions


def main():
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(DIAGRAM_DIR, exist_ok=True)

    for existing in os.listdir(DIAGRAM_DIR):
        if existing.endswith(".png"):
            os.remove(os.path.join(DIAGRAM_DIR, existing))

    total = 0
    for category, pdf_filename, expected_count in PDF_SOURCES:
        questions = extract_category(category, pdf_filename, expected_count)
        output_path = os.path.join(DATA_DIR, f"{category}.json")
        with open(output_path, "w", encoding="utf-8") as handle:
            json.dump(questions, handle, ensure_ascii=False, indent=2)
        total += len(questions)
        diagram_count = sum(1 for q in questions if "image" in q)
        opt_diagram_count = sum(1 for q in questions if any("image" in o for o in q["options"]))
        print(f"{category}: {len(questions)} questions, {diagram_count} prompt diagrams, {opt_diagram_count} option-diagram questions")

    print(f"Total extracted: {total}")


if __name__ == "__main__":
    main()
