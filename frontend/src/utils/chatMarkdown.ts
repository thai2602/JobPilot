/**
 * Model đôi khi làm rơi một dấu ngoặc ở tiêu đề tin dạng "[Hà Nội] Backend Developer",
 * cho ra "[Hà Nội] Backend Developer](/tim-viec/slug)" và link không hiển thị được.
 * Đưa phần trong ngoặc về "(Hà Nội)", đúng dạng mà backend gửi cho model.
 */
export const repairJobLinks = (markdown: string) =>
  markdown.replace(
    /(?<!\[)\[([^[\]\n]+)\]([^[\]\n]*)\]\((\/tim-viec\/[^)\s]+)\)/g,
    "[($1)$2]($3)",
  );
