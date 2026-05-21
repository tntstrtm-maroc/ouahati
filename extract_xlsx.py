import zipfile
import xml.etree.ElementTree as ET
import json
import re

def parse_xlsx(filename):
    with zipfile.ZipFile(filename, 'r') as z:
        shared_strings = []
        try:
            with z.open('xl/sharedStrings.xml') as f:
                root = ET.fromstring(f.read())
                ns = {'ns': root.tag.split('}')[0].strip('{')}
                for si in root.findall('ns:si', ns):
                    t = si.find('ns:t', ns)
                    shared_strings.append(t.text if t is not None else "")
        except KeyError:
            pass
            
        with z.open('xl/worksheets/sheet1.xml') as f:
            root = ET.fromstring(f.read())
            ns = {'ns': root.tag.split('}')[0].strip('{')}
            
            rows = []
            for row in root.find('ns:sheetData', ns).findall('ns:row', ns):
                current_row = []
                last_col_index = 0
                for c in row.findall('ns:c', ns):
                    col_ref = c.get('r')
                    col_letter = re.match(r"([A-Z]+)[0-9]+", col_ref).group(1)
                    col_index = 0
                    for char in col_letter:
                        col_index = col_index * 26 + (ord(char) - ord('A'))
                    
                    while last_col_index < col_index:
                        current_row.append("")
                        last_col_index += 1
                        
                    v = c.find('ns:v', ns)
                    val = v.text if v is not None else ""
                    if c.get('t') == 's' and val:
                        val = shared_strings[int(val)]
                    current_row.append(val)
                    last_col_index += 1
                    
                if any(current_row):
                    rows.append(current_row)
                    
            return rows

data = parse_xlsx('cities_data.xlsx')
# Assuming headers are: city, lat, lon or similar. Let's just dump and look at it.
open('files/apps/web/src/constants/cities.json', 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=2))
print("DONE")
