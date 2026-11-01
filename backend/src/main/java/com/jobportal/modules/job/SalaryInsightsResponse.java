package com.jobportal.modules.job;

import java.util.List;

/**
 * Thống kê lương (triệu đồng/tháng) từ các tin hiển thị trên JobPilot, kể cả tin đã hết hạn.
 * Mỗi tin lấy điểm giữa khoảng lương; dùng trung vị và tứ phân vị để không bị vài tin bất thường kéo lệch.
 */
public record SalaryInsightsResponse(
        int totalJobs,
        int jobsWithSalary,
        Group overall,
        List<Group> byLevel,
        List<Group> byIndustry) {

    /**
     * @param key   mã nhóm (cấp bậc dạng NHAN_VIEN, hoặc tên ngành)
     * @param p25   25% số tin trả thấp hơn mức này
     * @param p75   75% số tin trả thấp hơn mức này
     */
    public record Group(String key, int count, double median, double p25, double p75) {
    }
}
