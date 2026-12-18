// 450000 -> "₹4.5 LPA"
export function formatSalary(min, max) {
  const lpa = (value) => `${Number((value / 100000).toFixed(1))}`;
  if (!min && !max) return 'Not disclosed';
  if (!max) return `₹${lpa(min)}+ LPA`;
  return `₹${lpa(min)} - ${lpa(max)} LPA`;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// "React, Node.js" -> ["React", "Node.js"]
export function toList(text) {
  return text.split(',').map((item) => item.trim()).filter(Boolean);
}
