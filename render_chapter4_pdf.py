import os
from playwright.sync_api import sync_playwright
import pypdf

html_abs_path = os.path.abspath('MealMentor_AI_Chapter_4.html')
pdf_abs_path = os.path.abspath('MealMentor_AI_Chapter_4.pdf')

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto(f'file:///{html_abs_path.replace(os.sep, "/")}', wait_until='networkidle')

    page.pdf(
        path=pdf_abs_path,
        format='A4',
        margin={
            'top': '0.8in',
            'right': '0.9in',
            'bottom': '0.8in',
            'left': '1.25in'
        },
        print_background=True,
        display_header_footer=True,
        header_template='<div></div>',
        footer_template="""
          <div style="width:100%; text-align:center; font-size:10px; font-family:'Times New Roman', serif; color:#555;">
            <span class="pageNumber"></span>
          </div>
        """
    )
    browser.close()

reader = pypdf.PdfReader(pdf_abs_path)
print(f"Generated MealMentor_AI_Chapter_4.pdf with {len(reader.pages)} pages")
for i, page in enumerate(reader.pages):
    txt = page.extract_text().strip()
    first_line = txt.split('\n')[0] if txt else ''
    last_line = txt.split('\n')[-1] if txt else ''
    print(f"  Page {i+1}: top='{first_line[:40]}' bottom='{last_line[:40]}'")
