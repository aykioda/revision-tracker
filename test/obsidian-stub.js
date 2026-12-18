class Stub {}
module.exports = new Proxy({ setIcon() {} }, { get: (t, k) => (k in t ? t[k] : Stub) });
