"""
Invoice PDF Generator — Professional B2B invoice export for TheFiberTowel.
"""
import io
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.colors import HexColor
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_RIGHT, TA_CENTER


PRIMARY = HexColor("#F97316")
DARK = HexColor("#09090B")
BORDER = HexColor("#27272A")
MUTED = HexColor("#71717A")
WHITE = HexColor("#F8FAFC")


def generate_invoice_pdf(invoice: dict, customer: dict = None) -> bytes:
    """Generate a professional PDF invoice and return as bytes."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.75*inch, bottomMargin=0.75*inch,
                            leftMargin=0.75*inch, rightMargin=0.75*inch)

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle('InvoiceTitle', parent=styles['Heading1'],
                                  fontSize=24, textColor=DARK, spaceAfter=4,
                                  fontName='Helvetica-Bold')
    header_style = ParagraphStyle('Header', parent=styles['Normal'],
                                   fontSize=10, textColor=MUTED, fontName='Helvetica')
    value_style = ParagraphStyle('Value', parent=styles['Normal'],
                                  fontSize=11, textColor=DARK, fontName='Helvetica-Bold')
    small_style = ParagraphStyle('Small', parent=styles['Normal'],
                                  fontSize=8, textColor=MUTED, fontName='Helvetica')
    right_style = ParagraphStyle('Right', parent=styles['Normal'],
                                  fontSize=10, textColor=DARK, fontName='Helvetica', alignment=TA_RIGHT)

    elements = []

    # Header
    header_data = [
        [Paragraph('<font color="#F97316"><b>THEFIBERTOWEL</b></font>', title_style),
         Paragraph(f'<font size="18"><b>INVOICE</b></font>', ParagraphStyle('inv', parent=styles['Heading1'], fontSize=18, alignment=TA_RIGHT, textColor=DARK))],
        [Paragraph('B2B Microfiber Supply Infrastructure', small_style),
         Paragraph(f'<b>{invoice.get("invoice_number", "")}</b>', right_style)],
    ]
    header_table = Table(header_data, colWidths=[4*inch, 3*inch])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 0.3*inch))

    # Divider line
    divider_data = [['', '']]
    divider = Table(divider_data, colWidths=[7*inch, 0])
    divider.setStyle(TableStyle([
        ('LINEBELOW', (0, 0), (0, 0), 1, PRIMARY),
    ]))
    elements.append(divider)
    elements.append(Spacer(1, 0.3*inch))

    # Invoice meta + billing info
    created = invoice.get("created_at", "")[:10]
    due = invoice.get("due_date", "")[:10]
    status = invoice.get("status", "pending").upper()
    company = customer.get("company_name", "") if customer else ""
    email = customer.get("email", "") if customer else ""

    meta_data = [
        [Paragraph('<b>BILL TO:</b>', header_style), Paragraph('<b>INVOICE DETAILS:</b>', header_style)],
        [Paragraph(f'{company}', value_style), Paragraph(f'Date: {created}', header_style)],
        [Paragraph(f'{email}', header_style), Paragraph(f'Due Date: {due}', header_style)],
        [Paragraph(f'Industry: {customer.get("industry", "").replace("_", " ").title()}' if customer else '', header_style),
         Paragraph(f'Status: {status}', ParagraphStyle('Status', parent=header_style, textColor=HexColor("#16a34a") if status == "PAID" else HexColor("#F97316")))],
        [Paragraph(f'Payment: {invoice.get("payment_method", "").title()}', header_style), Paragraph('', header_style)],
    ]
    meta_table = Table(meta_data, colWidths=[3.5*inch, 3.5*inch])
    meta_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 0.4*inch))

    # Items table
    items = invoice.get("items", [])
    table_data = [
        [Paragraph('<b>ITEM</b>', ParagraphStyle('TH', parent=header_style, textColor=WHITE)),
         Paragraph('<b>SKU</b>', ParagraphStyle('TH', parent=header_style, textColor=WHITE)),
         Paragraph('<b>QTY</b>', ParagraphStyle('TH', parent=header_style, textColor=WHITE, alignment=TA_RIGHT)),
         Paragraph('<b>UNIT PRICE</b>', ParagraphStyle('TH', parent=header_style, textColor=WHITE, alignment=TA_RIGHT)),
         Paragraph('<b>TOTAL</b>', ParagraphStyle('TH', parent=header_style, textColor=WHITE, alignment=TA_RIGHT))],
    ]

    for item in items:
        qty = item.get("quantity", 0)
        unit = item.get("unit_price", 0)
        total = item.get("total", qty * unit)
        table_data.append([
            Paragraph(item.get("title", item.get("sku", "")), header_style),
            Paragraph(item.get("sku", ""), small_style),
            Paragraph(f'{qty:,}', right_style),
            Paragraph(f'${unit:.2f}', right_style),
            Paragraph(f'${total:,.2f}', right_style),
        ])

    item_table = Table(table_data, colWidths=[2.2*inch, 1.2*inch, 0.8*inch, 1.2*inch, 1.6*inch])
    item_table.setStyle(TableStyle([
        # Header row
        ('BACKGROUND', (0, 0), (-1, 0), DARK),
        ('TEXTCOLOR', (0, 0), (-1, 0), WHITE),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('TOPPADDING', (0, 0), (-1, 0), 8),
        # Body rows
        ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
        ('TOPPADDING', (0, 1), (-1, -1), 6),
        ('LINEBELOW', (0, 0), (-1, -2), 0.5, BORDER),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        # Alternating rows
        *[('BACKGROUND', (0, i), (-1, i), HexColor("#FAFAFA")) for i in range(2, len(table_data), 2)],
    ]))
    elements.append(item_table)
    elements.append(Spacer(1, 0.3*inch))

    # Totals
    subtotal = invoice.get("subtotal", 0)
    tax = invoice.get("tax", 0)
    total = invoice.get("total", 0)

    totals_data = [
        ['', '', '', Paragraph('Subtotal:', right_style), Paragraph(f'${subtotal:,.2f}', right_style)],
        ['', '', '', Paragraph('Tax:', right_style), Paragraph(f'${tax:,.2f}', right_style)],
    ]

    total_label_style = ParagraphStyle('TotalLabel', parent=right_style, fontSize=13, fontName='Helvetica-Bold')
    total_value_style = ParagraphStyle('TotalValue', parent=right_style, fontSize=13, fontName='Helvetica-Bold', textColor=PRIMARY)
    totals_data.append(['', '', '', Paragraph('<b>TOTAL:</b>', total_label_style), Paragraph(f'<b>${total:,.2f}</b>', total_value_style)])

    totals_table = Table(totals_data, colWidths=[2.2*inch, 1.2*inch, 0.8*inch, 1.2*inch, 1.6*inch])
    totals_table.setStyle(TableStyle([
        ('LINEABOVE', (3, 2), (4, 2), 1, PRIMARY),
        ('TOPPADDING', (0, 2), (-1, 2), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    elements.append(totals_table)
    elements.append(Spacer(1, 0.5*inch))

    # Net-30 notice
    if invoice.get("payment_terms") == "net_30":
        elements.append(Paragraph(
            '<b>PAYMENT TERMS:</b> Net-30. Payment due within 30 days of invoice date.',
            ParagraphStyle('Net30', parent=header_style, textColor=PRIMARY)
        ))
        elements.append(Spacer(1, 0.2*inch))

    # Footer
    elements.append(Spacer(1, 0.3*inch))
    footer_divider = Table([['', '']], colWidths=[7*inch, 0])
    footer_divider.setStyle(TableStyle([
        ('LINEBELOW', (0, 0), (0, 0), 0.5, BORDER),
    ]))
    elements.append(footer_divider)
    elements.append(Spacer(1, 0.15*inch))
    elements.append(Paragraph('TheFiberTowel — B2B Microfiber Supply Infrastructure', small_style))
    elements.append(Paragraph('sales@thefibertowel.com | thefibertowel.com', small_style))

    doc.build(elements)
    buffer.seek(0)
    return buffer.read()
