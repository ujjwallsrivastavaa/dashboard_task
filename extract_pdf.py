from pypdf import PdfReader
path = r'c:\Users\asus\Desktop\task\Team_Task_Manager_Assignment.pdf'
reader = PdfReader(path)
for i, page in enumerate(reader.pages, 1):
    print(f'--- PAGE {i} ---')
    text = page.extract_text() or ''
    print(text)
