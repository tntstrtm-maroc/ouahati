#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// -----------------------------------------
// إعدادات المنافذ (Pins Configuration)
// -----------------------------------------

// 1. حساس الحرارة والرطوبة (DHT11)
#define DHTPIN 2          // موصل بالمنفذ الرقمي 2
#define DHTTYPE DHT11     // نوع الحساس
DHT dht(DHTPIN, DHTTYPE);

// 2. حساس رطوبة التربة (Soil Moisture)
#define SOIL_PIN A0       // موصل بالمنفذ التماثلي A0

// 3. المرحّل / الروليه (Relay) لتشغيل المضخة (5V Water Pump)
#define RELAY_PIN 3       // موصل بالمنفذ الرقمي 3

// 4. شاشة العرض (LCD 16x2 I2C)
// ستحتاج إلى تحميل مكتبة "LiquidCrystal I2C" من مدير المكتبات في برنامج الأردوينو
LiquidCrystal_I2C lcd(0x27, 16, 2); // 0x27 هو العنوان الشائع للـ I2C (قد يكون 0x3F أحياناً)

// -----------------------------------------
// المتغيرات 
// -----------------------------------------
unsigned long previousMillis = 0; 
const long interval = 2000; // إرسال البيانات كل ثانيتين

int pumpState = LOW; // حالة المضخة (LOW = متوقفة, HIGH = تعمل)
                     // ملاحظة: بعض الروليهات تعمل بالعكس (Active Low)، إذا كانت المضخة تعمل والعكس صحيح، قم بتبديل HIGH بـ LOW.

void setup() {
  // بدء الاتصال التسلسلي (Serial) للتواصل مع صفحة الويب
  Serial.begin(9600);
  
  // تهيئة الحساسات والمخرجات
  dht.begin();
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, pumpState); // إيقاف المضخة في البداية
  
  // تهيئة شاشة الـ I2C وتشغيل الإضاءة الخلفية
  lcd.init();
  lcd.backlight();
  lcd.print("Smart Irrigation");
  lcd.setCursor(0, 1);
  lcd.print("System Starting.");
  delay(2000);
  lcd.clear();
}

void loop() {
  unsigned long currentMillis = millis();

  // 1. قراءة البيانات من الحساسات وإرسالها كل ثانيتين
  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;

    // قراءة الحرارة والرطوبة الجوية
    float h = dht.readHumidity();
    float t = dht.readTemperature();

    // قراءة رطوبة التربة (قيمة خام من 0 إلى 1023)
    int soilMoistureRaw = analogRead(SOIL_PIN);

    // التحقق من فشل قراءة DHT
    if (isnan(h) || isnan(t)) {
      // إرسال قيم افتراضية في حال الفشل
      Serial.print("0.0,0.0,");
      Serial.println(soilMoistureRaw);
    } else {
      // إرسال البيانات بالصيغة المطلوبة لصفحة الويب: Temp,Humidity,MoistureRaw
      Serial.print(t, 1);
      Serial.print(",");
      Serial.print(h, 1);
      Serial.print(",");
      Serial.println(soilMoistureRaw);
      
      // تحديث الشاشة
      updateLCD(t, h, soilMoistureRaw);
    }
  }

  // 2. استقبال أوامر التشغيل/الإيقاف من الموقع (تفعيل الري التلقائي أو اليدوي)
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim(); // إزالة المسافات الزائدة

    if (command == "PUMP_ON") {
      pumpState = HIGH; 
      digitalWrite(RELAY_PIN, pumpState); // تشغيل المضخة
      lcd.setCursor(0, 1);
      lcd.print("Pump: ON        ");
    } 
    else if (command == "PUMP_OFF") {
      pumpState = LOW;
      digitalWrite(RELAY_PIN, pumpState); // إيقاف المضخة
      lcd.setCursor(0, 1);
      lcd.print("Pump: OFF       ");
    }
  }
}

// دالة لتحديث الشاشة
void updateLCD(float temp, float hum, int soilRaw) {
  // حساب النسبة المئوية التقريبية للتربة لعرضها في الشاشة فقط
  int soilPercent = map(soilRaw, 1023, 0, 0, 100);
  if (soilPercent < 0) soilPercent = 0;
  if (soilPercent > 100) soilPercent = 100;

  lcd.setCursor(0, 0);
  lcd.print("T:");
  lcd.print((int)temp);
  lcd.print("C H:");
  lcd.print((int)hum);
  lcd.print("% S:");
  lcd.print(soilPercent);
  lcd.print("%  "); // مسافات لمسح الأرقام القديمة
  
  // إعادة كتابة حالة المضخة في السطر الثاني لكي لا تختفي
  lcd.setCursor(0, 1);
  if (pumpState == HIGH) {
    lcd.print("Pump: ON        ");
  } else {
    lcd.print("Pump: OFF       ");
  }
}