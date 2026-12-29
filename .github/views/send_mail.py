# G-FORCE 19013: mails views.csv for the full day that just ended (India time).
# Run views_csv.py first. "--dry" prints the mail and sends nothing.
import csv, os, smtplib, sys
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

HERE = os.path.dirname(os.path.abspath(__file__))
TO = 'omotecgforce@gmail.com'
now = datetime.now(timezone(timedelta(hours=5, minutes=30)))
day, before = now - timedelta(days=1), now - timedelta(days=2)
nice = lambda d: f'{d.day} {d:%B %Y}'

path = os.path.join(HERE, 'views.csv')
with open(path, encoding='utf-8-sig', newline='') as f:
    rows = list(csv.reader(f))
names, data = rows[0][1:], {r[0]: r[1:] for r in rows[1:]}

def block(d):
    v = data.get(f'{d:%Y-%m-%d}', ['0'] * len(names))
    return '\n'.join(f'{n}: {x}' for n, x in zip(names, v))

m = EmailMessage()
m['Subject'] = f'G-Force website views, full day {nice(day)}'
m['To'] = TO
m.set_content(f'''Hello G-Force,

Here are the website views for the full day of {nice(day)}:

{block(day)}

The day before ({nice(before)}):

{block(before)}

The all-time total for all pages is now {data['All-time total'][-1]}.

The full list is in the attached CSV.

Thank you
''')
with open(path, 'rb') as f:
    m.add_attachment(f.read(), maintype='text', subtype='csv', filename=f'views-{day:%Y-%m-%d}.csv')

if '--dry' in sys.argv:
    print(m['Subject'], '\n\n' + m.get_body().get_content())
    print('attachment:', [a.get_filename() for a in m.iter_attachments()])
    sys.exit()

# The job starts several times a night; one mail for each day is enough.
MARK = os.path.join(HERE, 'last_sent.txt')
if os.path.exists(MARK) and open(MARK).read().strip() == f'{day:%Y-%m-%d}':
    print('Already sent for', nice(day)); sys.exit()

user, pw = os.environ.get('GMAIL_USER', '').strip(), os.environ.get('GMAIL_APP_PASSWORD', '').replace(' ', '').strip()
def stop(why):  # shows on the run's page; never print the address or the password
    print('::error::Not sent: ' + why); sys.exit(1)
missing = [n for n, v in (('GMAIL_USER', user), ('GMAIL_APP_PASSWORD', pw)) if not v]
if missing: stop('secret missing or empty: ' + ', '.join(missing))
if '@' not in user: stop('GMAIL_USER must be the full Gmail address')
if len(pw) != 16: stop('GMAIL_APP_PASSWORD must be the 16-letter app password')
m['From'] = user
with smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=60) as s:
    try: s.login(user, pw)
    except smtplib.SMTPAuthenticationError as e: stop(f'Gmail refused the address and app password (code {e.smtp_code})')
    s.send_message(m)
with open(MARK, 'w') as f:
    f.write(f'{day:%Y-%m-%d}')
print('Sent:', m['Subject'])
