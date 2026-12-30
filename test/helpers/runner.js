// ตัวรันข้อสอบเล็ก ๆ ที่ใช้ร่วมกัน: พิมพ์ ✅/❌ ทีละข้อ สรุปท้ายไฟล์ และตั้ง exit code
// ให้ npm test ล้มเมื่อมีข้อใดผิด
function createRunner() {
  let passed = 0;
  let failed = 0;
  return {
    async test(name, fn) {
      try {
        await fn();
        console.log(`✅ ${name}`);
        passed += 1;
      } catch (err) {
        console.error(`❌ ${name}\n   ${err.message}`);
        failed += 1;
      }
    },
    finish() {
      console.log(failed === 0
        ? `\nผ่านทั้งหมด ${passed} ข้อ`
        : `\nล้ม ${failed} ข้อ จาก ${passed + failed} ข้อ`);
      process.exitCode = failed === 0 ? 0 : 1;
    },
  };
}

module.exports = { createRunner };
