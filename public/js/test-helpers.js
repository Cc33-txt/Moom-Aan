const ids = (list) => list.map((book) => book.id);
function check(name, actual, expected) {
  if (actual === expected) {
    console.log(`✅ ${name}`);
  } else {
    console.error(`❌ ${name}: ได้ ${actual} แต่ต้องได้ ${expected}`);
  }
}

function checkEqual(name, actual, expected) {
  check(name, JSON.stringify(actual), JSON.stringify(expected));
}
