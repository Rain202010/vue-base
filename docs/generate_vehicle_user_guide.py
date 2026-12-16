from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_BREAK

OUT = "/Users/rain/Develop/WebstormProjects/cattle-admin/docs/车辆管理模块客户使用手册.docx"
BLUE = "176B55"
DARK = "17324D"
LIGHT = "EAF4F1"
PALE = "F5F8FA"
GRAY = "667085"
WHITE = "FFFFFF"
RED = "B42318"
GOLD = "8A6116"


def set_rfonts(element, name):
    rfonts = element.get_or_add_rPr().get_or_add_rFonts()
    for attr in ("ascii", "hAnsi", "eastAsia", "cs"):
        rfonts.set(qn(f"w:{attr}"), name)


def set_font(run, size=11, bold=False, color="1F2937", name="Heiti SC"):
    run.font.name = name
    set_rfonts(run._element, name)
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = RGBColor.from_string(color)


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tcPr.append(shd)
    shd.set(qn("w:fill"), fill)


def cell_margins(cell, top=90, start=120, bottom=90, end=120):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcMar = tcPr.first_child_found_in("w:tcMar")
    if tcMar is None:
        tcMar = OxmlElement("w:tcMar")
        tcPr.append(tcMar)
    for m, v in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tcMar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tcMar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_cell_width(cell, width_dxa):
    tcPr = cell._tc.get_or_add_tcPr()
    tcW = tcPr.find(qn("w:tcW"))
    if tcW is None:
        tcW = OxmlElement("w:tcW")
        tcPr.append(tcW)
    tcW.set(qn("w:w"), str(width_dxa))
    tcW.set(qn("w:type"), "dxa")


def set_table_geometry(table, widths):
    table.autofit = False
    tblPr = table._tbl.tblPr
    tblW = tblPr.find(qn("w:tblW"))
    tblW.set(qn("w:w"), str(sum(widths)))
    tblW.set(qn("w:type"), "dxa")
    tblInd = OxmlElement("w:tblInd")
    tblInd.set(qn("w:w"), "120")
    tblInd.set(qn("w:type"), "dxa")
    tblPr.append(tblInd)
    grid = table._tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            set_cell_width(cell, widths[idx])
            cell_margins(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = paragraph.add_run("第 ")
    set_font(run, 9, color=GRAY)
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), "PAGE")
    paragraph._p.append(fld)
    run = paragraph.add_run(" 页")
    set_font(run, 9, color=GRAY)


doc = Document()
sec = doc.sections[0]
sec.page_width = Inches(8.5)
sec.page_height = Inches(11)
sec.top_margin = Inches(0.82)
sec.bottom_margin = Inches(0.75)
sec.left_margin = Inches(0.9)
sec.right_margin = Inches(0.9)
sec.header_distance = Inches(0.35)
sec.footer_distance = Inches(0.35)

styles = doc.styles
normal = styles["Normal"]
normal.font.name = "Heiti SC"
set_rfonts(normal._element, "Heiti SC")
normal.font.size = Pt(10.5)
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.25

for name, size, color, before, after in [
    ("Title", 28, DARK, 0, 8),
    ("Subtitle", 13, GRAY, 0, 10),
    ("Heading 1", 17, BLUE, 18, 9),
    ("Heading 2", 13, DARK, 13, 6),
    ("Heading 3", 11.5, DARK, 9, 4),
]:
    st = styles[name]
    st.font.name = "Heiti SC"
    set_rfonts(st._element, "Heiti SC")
    st.font.size = Pt(size)
    st.font.bold = name != "Subtitle"
    st.font.color.rgb = RGBColor.from_string(color)
    st.paragraph_format.space_before = Pt(before)
    st.paragraph_format.space_after = Pt(after)
    st.paragraph_format.keep_with_next = True

for style_name in ["List Bullet", "List Number"]:
    st = styles[style_name]
    st.font.name = "Heiti SC"
    set_rfonts(st._element, "Heiti SC")
    st.font.size = Pt(10.5)
    st.paragraph_format.left_indent = Inches(0.38)
    st.paragraph_format.first_line_indent = Inches(-0.19)
    st.paragraph_format.space_after = Pt(4)
    st.paragraph_format.line_spacing = 1.25

header = sec.header.paragraphs[0]
header.text = "车辆管理模块｜客户使用手册"
set_font(header.runs[0], 9, color=GRAY)
footer = sec.footer.paragraphs[0]
add_page_number(footer)


def para(text="", bold_prefix=None, color="1F2937", after=6):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(after)
    if bold_prefix and text.startswith(bold_prefix):
        r = p.add_run(bold_prefix)
        set_font(r, 10.5, True, color)
        r = p.add_run(text[len(bold_prefix):])
        set_font(r, 10.5, False, color)
    else:
        r = p.add_run(text)
        set_font(r, 10.5, False, color)
    return p


def bullet(text):
    p = doc.add_paragraph(style="List Bullet")
    set_font(p.add_run(text), 10.5)
    return p


current_step_num_id = None


def new_numbering_instance():
    numbering = doc.part.numbering_part.element
    num_ids = [int(n.get(qn("w:numId"))) for n in numbering.findall(qn("w:num"))]
    num_id = max(num_ids, default=0) + 1
    num = OxmlElement("w:num")
    num.set(qn("w:numId"), str(num_id))
    abstract = OxmlElement("w:abstractNumId")
    abstract.set(qn("w:val"), "7")
    num.append(abstract)
    override = OxmlElement("w:lvlOverride")
    override.set(qn("w:ilvl"), "0")
    start = OxmlElement("w:startOverride")
    start.set(qn("w:val"), "1")
    override.append(start)
    num.append(override)
    numbering.append(num)
    return num_id


def step(text):
    global current_step_num_id
    if not doc.paragraphs or doc.paragraphs[-1].style.name != "List Number":
        current_step_num_id = new_numbering_instance()
    p = doc.add_paragraph(style="List Number")
    pPr = p._p.get_or_add_pPr()
    numPr = pPr.get_or_add_numPr()
    ilvl = OxmlElement("w:ilvl")
    ilvl.set(qn("w:val"), "0")
    numId = OxmlElement("w:numId")
    numId.set(qn("w:val"), str(current_step_num_id))
    numPr.append(ilvl)
    numPr.append(numId)
    set_font(p.add_run(text), 10.5)
    return p


def callout(title, text, kind="info"):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    set_table_geometry(table, [9360])
    c = table.cell(0, 0)
    shade(c, LIGHT if kind == "info" else ("FFF4E5" if kind == "warn" else "FEE4E2"))
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(title + "　")
    set_font(r, 10.5, True, BLUE if kind == "info" else (GOLD if kind == "warn" else RED))
    r = p.add_run(text)
    set_font(r, 10.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(1)


def table(headers, rows, widths):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    hdr = t.rows[0].cells
    for i, text in enumerate(headers):
        shade(hdr[i], BLUE)
        p = hdr[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_font(p.add_run(text), 10, True, WHITE)
    for row in rows:
        cells = t.add_row().cells
        for i, value in enumerate(row):
            if len(t.rows) % 2 == 1:
                shade(cells[i], PALE)
            p = cells[i].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i == 0 else WD_ALIGN_PARAGRAPH.LEFT
            set_font(p.add_run(str(value)), 9.5)
    set_table_geometry(t, widths)
    for row in t.rows:
        row._tr.get_or_add_trPr()
    doc.add_paragraph().paragraph_format.space_after = Pt(1)
    return t


def page_break():
    doc.add_page_break()


# Cover: customer_pack pattern
doc.add_paragraph().paragraph_format.space_after = Pt(58)
p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(8)
r = p.add_run("客户操作手册")
set_font(r, 12, True, BLUE)
p = doc.add_paragraph(style="Title")
p.add_run("车辆管理模块")
p = doc.add_paragraph(style="Subtitle")
p.add_run("车辆预约 · 访客登记 · 门岗出入 · 打印管理")

doc.add_paragraph().paragraph_format.space_after = Pt(18)
table(
    ["文档信息", "内容"],
    [
        ("适用对象", "审批人员、门岗人员、系统管理员及外部预约人"),
        ("适用系统", "卡板/车辆综合管理平台 — 车辆管理模块"),
        ("文档版本", "V1.0"),
        ("编制日期", "2026年7月19日"),
    ],
    [1900, 7460],
)
doc.add_paragraph().paragraph_format.space_after = Pt(24)
callout("使用说明", "不同账号可见的菜单和按钮由管理员在后台配置。若页面或按钮不可见，请先联系管理员核对权限。")

page_break()
doc.add_heading("快速开始", level=1)
para("车辆管理模块围绕“预约—审核—进门—出门—留档”形成闭环。客户首次使用时，建议按以下顺序完成基础配置和业务验证。")
table(
    ["步骤", "操作", "负责人", "完成标准"],
    [
        ("1", "配置部门、账号和车辆管理权限", "系统管理员", "相关人员能看到对应菜单和按钮"),
        ("2", "维护常用来访事由", "系统管理员", "H5访客预约可选择事由"),
        ("3", "配置车辆申请单和访客单打印模板", "管理员/门岗", "测试打印版式正确"),
        ("4", "通过H5提交一条车辆预约", "申请人", "后台出现待审核记录"),
        ("5", "完成审核、进门和出门", "审批人/门岗", "出入记录状态变为已出门"),
    ],
    [720, 3500, 1800, 3340],
)
doc.add_heading("业务流程", level=2)
para("车辆预约：申请人提交预约 → 审批人员通过或驳回 → 已通过记录可打印并办理进门 → 门岗办理出门。")
para("访客预约：申请人通过H5提交，或门岗刷身份证建档 → 有效记录可打印 → H5来源记录可直接办理进门 → 门岗办理出门。")
callout("状态提醒", "车辆预约只有“已通过”状态才能打印和办理进门；出入记录只有“已进门”状态才能办理出门。", "warn")

doc.add_heading("1. 模块概览", level=1)
table(
    ["功能菜单", "主要用途"],
    [
        ("车辆预约", "查询预约、审批、驳回、查看详情、打印、办理车辆进门"),
        ("访客预约", "查询访客预约、刷身份证建档、查看详情、打印、办理访客进门"),
        ("身份证读卡调试", "检测神思身份证阅读器、读取证件并自动生成访客预约"),
        ("打印模板设置", "配置车辆申请单和访客单的纸张、字段及打印样式"),
        ("出入记录", "统一查询车辆/访客出入记录，办理进门、出门和补充事由"),
        ("来访事由", "维护H5访客预约可选择的来访事由"),
    ],
    [2100, 7260],
)

page_break()
doc.add_heading("2. 登录、菜单与权限", level=1)
doc.add_heading("2.1 登录系统", level=2)
step("使用管理员提供的系统地址打开登录页。")
step("输入用户名和密码后登录。")
step("在左侧菜单中进入“车辆管理”，选择需要使用的功能。")
callout("安全建议", "首次登录后请按企业安全规范修改密码；不要多人共用审批或门岗账号。", "warn")

doc.add_heading("2.2 常见岗位权限", level=2)
table(
    ["岗位", "建议权限"],
    [
        ("审批人员", "车辆预约查询、详情、通过、驳回"),
        ("门岗人员", "车辆/访客预约查询、打印、进门、出门、补充事由"),
        ("系统管理员", "来访事由维护、打印模板配置、读卡调试及全部查询权限"),
        ("外部预约人", "无需后台账号，通过公开H5页面提交预约"),
    ],
    [2100, 7260],
)
para("后台配置决定菜单和按钮是否显示。用户登录后若权限发生变化，建议退出并重新登录，使权限立即刷新。")

doc.add_heading("3. 外部H5预约", level=1)
para("预约人使用管理员提供的“来访预约”链接，无需登录后台。页面提供“车辆预约”和“访客预约”两个入口。")
doc.add_heading("3.1 提交车辆预约", level=2)
step("选择“车辆预约”。")
step("填写车牌号、司机姓名、手机号和车辆用途。车牌号支持5～10位字符。")
step("选择预计进场日期和时间；不可选择过去日期。")
step("选择审批部门。")
step("勾选个人信息使用说明后，点击“提交预约”。")
step("保存页面显示的预约编号，等待审批。")

doc.add_heading("3.2 提交访客预约", level=2)
step("选择“访客预约”。")
step("填写访客姓名和11位手机号。")
step("按需填写身份证号并选择拜访部门。身份证号用于门岗快速核验。")
step("选择来访事由；该选项由后台“来访事由”菜单维护。")
step("勾选个人信息使用说明并提交，保存预约编号。")
callout("隐私提示", "预约信息仅应用于本次来访审批、身份核验和出入记录管理。操作人员应按照企业制度保护个人信息。")

page_break()
doc.add_heading("4. 车辆预约管理", level=1)
doc.add_heading("4.1 查询预约", level=2)
para("进入“车辆预约”后，可按车牌号、司机姓名、手机号、车辆用途、审批状态、审批部门和创建时间组合查询。点击工具栏“查询”执行筛选，点击“刷新”获取最新数据。")
table(
    ["状态", "含义", "可用操作"],
    [
        ("待审核", "预约已提交，等待审批", "详情、通过、驳回"),
        ("已通过", "审批通过，可进入门岗流程", "详情、打印、进门"),
        ("已驳回", "预约未获批准", "详情"),
    ],
    [1600, 3500, 4260],
)

doc.add_heading("4.2 审核通过", level=2)
step("找到状态为“待审核”的预约，点击“通过”。")
step("核对车牌号与司机姓名，可填写审批意见。")
step("点击确认。成功后状态更新为“已通过”。")

doc.add_heading("4.3 驳回预约", level=2)
step("找到待审核记录，点击“驳回”。")
step("填写驳回原因。驳回原因是必填项。")
step("确认提交，记录状态更新为“已驳回”。")

doc.add_heading("4.4 打印与进门", level=2)
para("审批通过后可点击“打印”生成车辆预约申请单。办理进门时点击“进门”，核对“车牌号 · 司机姓名”，按需填写操作备注后确认。系统将生成对应出入记录。")
callout("防重复操作", "已生成出入记录或本次页面已完成进门的预约，不再显示“进门”按钮。若状态未及时变化，请先刷新列表。", "warn")

doc.add_heading("5. 访客预约管理", level=1)
doc.add_heading("5.1 查询和查看", level=2)
para("可按姓名、手机号、身份证号、来访事由、预约来源、拜访部门和创建时间查询。预约来源包括“H5提交”和“刷身份证”。")
doc.add_heading("5.2 手工刷身份证建档", level=2)
step("点击列表顶部的“刷身份证”。")
step("录入姓名和身份证号；手机号和来访事由可选填。")
step("点击确认，系统生成来源为“刷身份证”的访客预约。")
para("该入口可用于设备不可用时的人工登记。若需要由硬件自动读取证件，请使用“身份证读卡调试”功能。")
doc.add_heading("5.3 访客打印与进门", level=2)
para("有效访客记录可打印访客单。H5提交且状态有效、尚未生成出入记录的预约，可在列表中点击“进门”。刷身份证生成的预约通常由读卡/门岗流程继续处理。")

page_break()
doc.add_heading("6. 出入记录管理", level=1)
para("“出入记录”统一展示车辆和访客的门岗状态。可按类型、姓名、车牌号、身份证号、事由、状态、部门、进门时间和出门时间查询。")
table(
    ["状态", "说明", "下一步"],
    [
        ("未进门", "已有关联预约但尚未完成进门", "点击“进门”"),
        ("已进门", "人员或车辆已进入", "离场时点击“出门”"),
        ("已出门", "本次来访流程已结束", "查看详情或留档"),
    ],
    [1600, 4160, 3600],
)
doc.add_heading("6.1 办理进门", level=2)
step("核对记录类型、姓名/车牌号、部门和事由。")
step("点击“进门”，按需填写操作备注。")
step("确认后检查状态是否变为“已进门”，并核对进门时间和进门岗。")

doc.add_heading("6.2 办理出门", level=2)
step("找到状态为“已进门”的记录。")
step("点击“出门”，按需填写操作备注。")
step("确认后检查状态是否变为“已出门”，并核对出门时间和出门岗。")

doc.add_heading("6.3 补充来访事由", level=2)
para("当记录类型为“访客”且事由为空时，操作列显示“补充事由”。点击后填写来访事由并确认。已经有事由的记录不会显示该按钮。")
callout("交接要求", "门岗换班前应检查仍处于“已进门”状态的记录，确认现场人员/车辆是否尚未离场，避免漏办出门。", "warn")

doc.add_heading("7. 来访事由维护", level=1)
para("来访事由用于规范访客预约填写内容。启用的事由会出现在H5访客预约选项中。")
doc.add_heading("7.1 新增事由", level=2)
step("进入“来访事由”，点击“新增来访事由”。")
step("填写事由名称，例如“商务洽谈”“设备维修”“送货”。")
step("设置排序值和状态。排序值越小通常越靠前。")
step("确认保存。")
doc.add_heading("7.2 编辑、禁用与删除", level=2)
para("点击“编辑”可修改名称、排序和状态。不再使用但需要保留历史关联的事由，建议设置为“禁用”；确认没有业务关联需求后再删除。")

page_break()
doc.add_heading("8. 打印模板设置", level=1)
para("系统分别保存“车辆申请单”和“访客单”模板。模板保存在当前浏览器中，因此更换电脑、浏览器或清理浏览器数据后，需要重新配置。")
table(
    ["配置项", "说明"],
    [
        ("打印标题/副标题", "设置单据顶部名称和辅助说明"),
        ("纸张规格", "支持A4、A5和80mm热敏纸"),
        ("纸张方向", "A4/A5支持纵向或横向；80mm固定适配热敏纸"),
        ("内容列数", "A4/A5可选择单列或双列"),
        ("正文字号", "支持10～20px"),
        ("显示边框", "控制打印字段区域是否显示边框"),
        ("签字区域", "控制申请人、门卫签字区域"),
        ("打印时间", "控制页尾是否显示实际打印时间"),
        ("页脚说明", "填写现场管理规定或提示语"),
        ("打印字段", "勾选需要展示的字段，至少保留一个"),
    ],
    [2200, 7160],
)
doc.add_heading("8.1 配置并验证", level=2)
step("选择“车辆申请单”或“访客单”页签。")
step("调整纸张、方向、列数、字号和字段，右侧实时查看预览。")
step("点击“测试打印”，检查打印机纸张设置和内容是否完整。")
step("确认无误后点击“保存模板”。")
para("如需恢复系统初始配置，点击“恢复默认”。恢复后建议再次测试打印。")

doc.add_heading("9. 身份证读卡调试", level=1)
callout("环境要求", "该功能依赖神思身份证阅读器和ActiveX控件，通常需要Windows、已安装厂商控件，并使用支持ActiveX的兼容浏览环境。普通现代浏览器可能无法加载控件。", "warn")
doc.add_heading("9.1 设备连接与读卡", level=2)
step("连接身份证阅读器并安装厂商驱动、控件和授权文件。")
step("打开“身份证读卡调试”，确认页面显示“控件已加载”。")
step("设置串口号和波特率（默认115200），点击连接设备。")
step("启动自动读卡或手动读卡，将身份证放到感应区。")
step("核对姓名、证件号码等读取结果。开启“自动提交”时，读卡成功后系统自动生成预约。")
step("完成后移开证件，可点击“继续下一位”。")

doc.add_heading("9.2 常见设备错误", level=2)
table(
    ["现象/返回码", "处理建议"],
    [
        ("未检测到ActiveX控件", "确认使用Windows兼容环境，并重新安装、启用厂商控件"),
        ("-6 设备连接错误", "检查USB/串口连接、端口号、驱动及设备供电"),
        ("-7 未找到卡", "移开身份证后重新放置，确保卡片位于感应区"),
        ("-5 授权文件错误", "联系设备供应商检查软件授权文件"),
        ("-11 照片解码失败", "重新读卡；持续出现时重装控件或联系设备供应商"),
        ("接收数据超时", "检查设备连接后停止读卡并重新启动"),
    ],
    [2500, 6860],
)

page_break()
doc.add_heading("10. 常见问题", level=1)
table(
    ["问题", "处理方法"],
    [
        ("看不到车辆管理菜单", "联系管理员检查后台菜单分配、角色权限和租户套餐；退出后重新登录"),
        ("看不到通过、驳回或进出门按钮", "按钮受权限及业务状态双重控制；先核对账号权限和当前记录状态"),
        ("车辆预约没有“进门”按钮", "确认预约已通过、尚未生成出入记录，并刷新列表"),
        ("访客没有“进门”按钮", "确认来源为H5提交、状态有效且尚未生成出入记录"),
        ("不能办理出门", "只有状态为“已进门”的出入记录才显示“出门”按钮"),
        ("H5没有来访事由选项", "在后台新增并启用来访事由，然后刷新H5页面"),
        ("打印样式换电脑后丢失", "模板保存在浏览器本地，需要在新电脑/新浏览器重新配置"),
        ("列表不是最新状态", "点击工具栏刷新；必要时重新登录"),
    ],
    [3000, 6360],
)

doc.add_heading("11. 日常检查清单", level=1)
doc.add_heading("审批人员", level=2)
bullet("及时处理待审核车辆预约，核对车牌号、司机、用途、进场时间和审批部门。")
bullet("驳回时填写清晰原因，便于申请人和现场人员理解。")
doc.add_heading("门岗人员", level=2)
bullet("进门前核对人员/车辆与预约信息一致。")
bullet("每次进门、出门操作后确认状态和时间更新成功。")
bullet("换班前检查仍在场记录，做好交接。")
bullet("打印前检查模板与纸张规格，避免缺字段或裁切。")
doc.add_heading("系统管理员", level=2)
bullet("定期检查人员权限，遵循最小权限原则。")
bullet("维护启用的来访事由和部门信息。")
bullet("读卡设备异常时保存页面日志和返回码，便于供应商定位。")
bullet("提醒操作人员妥善处理身份证号、手机号等个人信息。")

# Keep table rows together where possible and repeat headers.
for t in doc.tables:
    if t.rows:
        trPr = t.rows[0]._tr.get_or_add_trPr()
        tblHeader = OxmlElement("w:tblHeader")
        tblHeader.set(qn("w:val"), "true")
        trPr.append(tblHeader)
    for row in t.rows:
        trPr = row._tr.get_or_add_trPr()
        cantSplit = OxmlElement("w:cantSplit")
        trPr.append(cantSplit)

doc.core_properties.title = "车辆管理模块客户使用手册"
doc.core_properties.subject = "车辆预约、访客登记与门岗出入操作说明"
doc.core_properties.author = "系统实施团队"
doc.core_properties.keywords = "车辆管理, 访客预约, 门岗, 使用手册"
doc.save(OUT)
print(OUT)
