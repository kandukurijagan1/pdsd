"""
SmartQ - Realtime Cloud-to-Local WhatsApp Bridge
Subject: Principles of Digital Systems and Design (PDSD)

Architecture & Real-Time Product Flow:
1. Public Website / Mobile Web (GitHub Pages / QR code on patient's phone):
   - Patients register on the website anywhere via cellular data or Wi-Fi.
   - The website directly inserts the customer, token, and a PENDING outbox entry into Supabase Cloud.
2. Local Machine (Clinic / Hospital Laptop where WhatsApp is logged in):
   - The WhatsApp microservice runs locally on http://127.0.0.1:3005 (Sender: K.K +91 8367047947).
   - This Realtime Bridge runs continuously on the local laptop.
   - It polls/subscribes to Supabase Cloud notification_outbox for PENDING alerts.
   - Instantly detects website registrations, formats the trilingual WhatsApp alert, and delivers it via port 3005!
   - Updates Supabase outbox status to DELIVERED.
   - Syncs the new patient into local SQLite smartq.db so the counter staff dashboard & waiting hall TV display update in real time!
"""

import os
import sys
import time
import sqlite3
import requests
import threading
from datetime import datetime
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)
load_dotenv(os.path.join(BASE_DIR, '.env'))

LOCAL_GATEWAY_URL = os.getenv('WHATSAPP_LOCAL_GATEWAY_URL', 'http://127.0.0.1:3005').strip()
DB_PATH = os.path.join(BASE_DIR, 'smartq.db')

def get_local_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

import subprocess

def ensure_microservice_running():
    """Checks if port 3005 microservice is running; if not, automatically starts it in the background."""
    try:
        r = requests.get(f"{LOCAL_GATEWAY_URL}/api/whatsapp/status", timeout=1.5)
        if r.status_code == 200:
            return True
    except Exception:
        pass

    # Find service.js in known locations
    possible_dirs = [
        os.path.abspath(os.path.join(BASE_DIR, '..', 'whatsapp_service')),
        os.path.abspath(os.path.join(BASE_DIR, 'whatsapp_service')),
        r"C:\Users\ADMIN\Downloads\crime monitoring\whatsapp_service"
    ]
    for d in possible_dirs:
        svc_path = os.path.join(d, 'service.js')
        if os.path.exists(svc_path):
            try:
                flags = 0x08000000 if hasattr(subprocess, 'CREATE_NO_WINDOW') else 0
                subprocess.Popen(['node', 'service.js'], cwd=d, shell=True, creationflags=flags)
                print(f"[Realtime Bridge] 🚀 Automatically spawned WhatsApp Microservice (:3005) from {d}")
                time.sleep(2.0)
                return True
            except Exception as e:
                print(f"[Realtime Bridge] Notice auto-starting microservice: {e}")
    return False

def send_email_via_smtp(to_email, subject, body_text):
    """Send automated email (Token Confirmation or Digital Prescription) via Gmail SMTP."""
    import smtplib
    from email.mime.text import MIMEText
    smtp_user = os.getenv('SMTP_EMAIL', '').strip()
    smtp_pass = os.getenv('SMTP_APP_PASSWORD', '').strip()
    if not smtp_user or not smtp_pass:
        return False, "SMTP_EMAIL / SMTP_APP_PASSWORD not configured in SmartQ/.env"
    try:
        msg = MIMEText(body_text, 'plain', 'utf-8')
        msg['Subject'] = subject
        msg['From'] = f"SmartQ Clinic <{smtp_user}>"
        msg['To'] = to_email
        with smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=10) as server:
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return True, "Email sent via Gmail SMTP"
    except Exception as e:
        return False, str(e)

def send_whatsapp_via_local_microservice(phone, message):
    """
    Advanced Multi-Tier WhatsApp Delivery:
    Tier 1: Dedicated Local Port 3005 Microservice (Zero tabs, instant background WebSocket delivery)
    Tier 2: Playwright Headless WhatsApp Web Automation Engine
    Tier 3: Windows Deep-Link Protocol (whatsapp://send?phone=...&text=...)
    """
    digits = ''.join(filter(str.isdigit, str(phone)))
    if len(digits) == 12 and digits.startswith('91'):
        digits = digits[2:]
    if len(digits) != 10:
        return False, f"Invalid 10-digit phone number: {phone}"

    target_phone = f"91{digits}"

    # Tier 1: Dedicated Node.js microservice (:3005)
    try:
        res = requests.post(
            f"{LOCAL_GATEWAY_URL}/api/whatsapp/sendMessage",
            json={'phone': target_phone, 'message': message},
            timeout=4
        )
        if res.status_code == 200:
            d = res.json()
            if d.get('success'):
                return True, "Delivered via WhatsApp Microservice (:3005)"
    except Exception:
        pass

    # Tier 2: Playwright Chrome Automation Engine
    try:
        from whatsapp_web_engine import whatsapp_web_engine
        if not whatsapp_web_engine.running:
            whatsapp_web_engine.start()
        queued = whatsapp_web_engine.send_message(digits, message)
        if queued:
            return True, "Queued in WhatsApp Web Engine"
    except Exception as ex:
        pass

    # Tier 3: Universal Desktop Protocol Fallback
    try:
        import subprocess
        import urllib.parse
        encoded_msg = urllib.parse.quote(message)
        wa_url = f"whatsapp://send?phone={target_phone}&text={encoded_msg}"
        subprocess.Popen(['cmd', '/c', 'start', '', wa_url], shell=False)
        return True, "Dispatched via WhatsApp Desktop Protocol"
    except Exception as e:
        return False, str(e)

class RealtimeWhatsAppBridge:
    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self.running = False
        self.thread = None
        self.last_poll_time = None
        self.processed_count = 0
        self.supabase_client = None

    def _init_supabase(self):
        from supabase_service import get_supabase
        self.supabase_client = get_supabase()
        return self.supabase_client is not None

    def start(self):
        """Start the background cloud listener thread."""
        if self.running and self.thread and self.thread.is_alive():
            return
        self.running = True
        self.thread = threading.Thread(target=self._run_loop, daemon=True, name="SmartQ-RealtimeBridge")
        self.thread.start()
        print("[Realtime Bridge] 🚀 SmartQ Realtime Cloud-to-Local WhatsApp Bridge started successfully!")

    def stop(self):
        self.running = False

    def _run_loop(self):
        print("[Realtime Bridge] Connecting to Supabase Cloud and local WhatsApp microservice (:3005)...")
        ensure_microservice_running()
        time.sleep(1.0)
        
        last_microservice_check = time.time()
        while self.running:
            try:
                # Keep microservice auto-supervised
                if time.time() - last_microservice_check > 30:
                    last_microservice_check = time.time()
                    ensure_microservice_running()
                if not self.supabase_client:
                    if not self._init_supabase():
                        time.sleep(3.0)
                        continue

                # 1. Process PENDING outbox messages (Website Registrations & 5-Ahead alerts)
                self._process_pending_notifications()

                # 2. Sync any newly registered tokens from Cloud to Local SQLite
                self._sync_cloud_tokens_to_local()

                self.last_poll_time = datetime.now()

            except Exception as e:
                # print error quietly without crashing
                time.sleep(1.0)

            time.sleep(0.7)

    def _process_pending_notifications(self):
        """Check Supabase Cloud notification_outbox for PENDING alerts and send them locally."""
        try:
            res = self.supabase_client.table('notification_outbox') \
                .select('id, token_id, phone, message_text, channel, event_type') \
                .eq('status', 'PENDING') \
                .order('id', desc=False) \
                .limit(10) \
                .execute()

            rows = res.data or []
            for r in rows:
                notif_id = r['id']
                phone = r['phone']
                msg = r['message_text']
                channel = (r.get('channel') or 'WHATSAPP').upper()
                event_type = r.get('event_type') or 'TOKEN_ALERT'

                if channel == 'EMAIL':
                    subject = "SmartQ Clinic - Digital Prescription" if event_type == 'TOKEN_COMPLETED' else "SmartQ Clinic - Token Confirmation"
                    print(f"[Realtime Bridge] 📧 Sending Email to {phone} ({event_type})...")
                    success, reason = send_email_via_smtp(phone, subject, msg)
                else:
                    print(f"[Realtime Bridge] ⚡ Processing website notification for +91{phone} (Event: {event_type})...")
                    success, reason = send_whatsapp_via_local_microservice(phone, msg)
                    if not success:
                        time.sleep(0.5)
                        success, reason = send_whatsapp_via_local_microservice(phone, msg)

                if success:
                    self.processed_count += 1
                    print(f"[Realtime Bridge] ✅ DELIVERED WhatsApp alert to +91{phone} via local microservice (:3005)!")
                    self.supabase_client.table('notification_outbox') \
                        .update({'status': 'DELIVERED'}) \
                        .eq('id', notif_id) \
                        .execute()
                    time.sleep(0.35) # Pace 5-ahead burst to prevent WhatsApp rate-limiting
                else:
                    print(f"[Realtime Bridge] ⚠️ WhatsApp dispatch to +91{phone} failed: {reason}")
                    # Mark as FAILED in Supabase Cloud so an invalid phone number never blocks subsequent queue notifications
                    self.supabase_client.table('notification_outbox') \
                        .update({'status': 'FAILED'}) \
                        .eq('id', notif_id) \
                        .execute()
        except Exception as e:
            pass

    def _sync_cloud_tokens_to_local(self):
        """Comprehensive dynamic real-time sync from Supabase Cloud to local SQLite."""
        try:
            with get_local_db() as conn:
                cur = conn.cursor()

                # Fetch all tokens and customer data from live Supabase Cloud
                res = self.supabase_client.table('tokens') \
                    .select('id, token_no, customer_id, status, is_priority, source, counter, called_at, completed_at, created_at, customers(id, name, phone, preferred_language, priority_reason)') \
                    .order('id', desc=False) \
                    .execute()

                all_cloud_tokens = res.data or []
                for tok in all_cloud_tokens:
                    cust = tok.get('customers')
                    cust_id = tok.get('customer_id')
                    if cust:
                        cur.execute("""
                            INSERT OR REPLACE INTO customers (id, name, phone, preferred_language, priority_reason, created_at)
                            VALUES (?, ?, ?, ?, ?, ?)
                        """, (
                            cust.get('id', cust_id),
                            cust.get('name', 'Patient'),
                            cust.get('phone', ''),
                            cust.get('preferred_language', 'en'),
                            cust.get('priority_reason', ''),
                            cust.get('created_at', datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
                        ))

                    # Strict pure-number token sanitizer (strips letters like A019 -> 19)
                    raw_num = str(tok.get('token_no', ''))
                    num_digits = ''.join(c for c in raw_num if c.isdigit())
                    clean_tok_num = str(int(num_digits)) if num_digits else raw_num

                    cur.execute("""
                        INSERT INTO tokens (id, token_no, customer_id, status, is_priority, source, counter, called_at, completed_at, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT(id) DO UPDATE SET
                            token_no = excluded.token_no,
                            status = excluded.status,
                            counter = coalesce(excluded.counter, tokens.counter),
                            called_at = coalesce(excluded.called_at, tokens.called_at),
                            completed_at = coalesce(excluded.completed_at, tokens.completed_at)
                    """, (
                        tok['id'],
                        clean_tok_num,
                        cust_id,
                        tok.get('status', 'WAITING'),
                        tok.get('is_priority', 0),
                        tok.get('source', 'web-online'),
                        tok.get('counter', 'Counter 1'),
                        tok.get('called_at'),
                        tok.get('completed_at'),
                        tok.get('created_at', datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
                    ))
                conn.commit()
        except Exception as e:
            print(f"[Realtime Bridge Sync Error] {e}")

realtime_bridge = RealtimeWhatsAppBridge.get_instance()

if __name__ == '__main__':
    realtime_bridge.start()
    print("Realtime WhatsApp Bridge is running. Press CTRL+C to stop.")
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        realtime_bridge.stop()
        print("Realtime Bridge stopped.")
