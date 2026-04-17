import React, { useEffect, useState } from "react";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Card, CardHeader, CardBody } from "reactstrap";
import api from "../../../constants/api";

ChartJS.register(ArcElement, Tooltip, Legend);

const DepartmentWiseProduct = () => {
  const [chartData, setChartData] = useState({});
  const [percentages, setPercentages] = useState([]);

  useEffect(() => {
    api
      .get("/product/CategorywiseProductReport")
      .then((res) => {
        const departments = res.data.map(
          (item) => item.category_with_percentage?.split(' (')[0] || item.category_name || item.department_with_percentage?.split(' (')[0] || 'Unknown'
        );
        const sales = res.data.map((item) => item.total_sales_value);

        // calculate percentage share
        const totalSales = sales.reduce((a, b) => a + b, 0);
        const percents = sales.map((val) =>
          totalSales > 0 ? ((val / totalSales) * 100).toFixed(2) : "0.00"
        );
        setPercentages(percents);

        setChartData({
          labels: departments,
          datasets: [
            {
              label: "Product Department Sales",
              data: sales,
              backgroundColor: [
                "#FF9999", // soft red
                "#FFB366", // light orange
                "#FFFF99", // soft yellow
                "#99FF99", // light green
                "#99CCFF", // sky blue
                "#CC99FF", // light purple
                "#FFCC99", // peach
                "#66CCCC", // teal
                "#FF99CC", // pink
                "#C2C2F0", // soft violet
              ],
              borderColor: "#fff",
              borderWidth: 2,
            },
          ],
        });
      })
      .catch((err) => console.error("API Error:", err));
  }, []);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
      },
      tooltip: {
        callbacks: {
          label(context) {
            const fullLabel = context.label || "";
            const value = Number(context.parsed) || 0;
            const percent = percentages[context.dataIndex]
              ? `${percentages[context.dataIndex]}%`
              : "0.00%";
            return `${fullLabel} (${percent}): ${value.toFixed(2)}`;
          },
        },
      },
    },
  };

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <h5 className="mb-0">Product Category Sales</h5>
      </CardHeader>
      <CardBody style={{ position: 'relative', height: '320px' }}>
        {chartData.labels ? (
          <Pie data={chartData} options={options} />
        ) : (
          <p>Loading...</p>
        )}
      </CardBody>
    </Card>
  );
};

export default DepartmentWiseProduct;
