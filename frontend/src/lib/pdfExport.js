import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// PDF uses ASCII "INR " to avoid font glyph issues across PDF readers
function pdfInr(amount) {
  const num = Number(amount || 0);
  const rounded = Math.round(num * 100) / 100;
  return `INR ${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: Math.abs(rounded % 1) < 0.005 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function exportScenarioPdf(estimate, scenarioMeta = null) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const leftMargin = 40;
  const rightMargin = 40;
  const contentWidth = pageWidth - leftMargin - rightMargin;
  const title = scenarioMeta?.name || estimate.workload?.name || 'CloudWise Scenario Report';

  // Header banner (Primary Purple #6D28D9)
  doc.setFillColor(109, 40, 217);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 86, pageWidth, 4, 'F');

  doc.setTextColor(255, 253, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('CloudWise', 40, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Cloud Service-Model, Elasticity and Cost Report (ABES Cloud Rate Card)', 40, 62);

  doc.setFontSize(9);
  const generated = new Date().toLocaleString('en-IN');
  doc.text(`Generated: ${generated}`, pageWidth - 40, 40, { align: 'right' });
  if (scenarioMeta?.id) {
    doc.text(`Scenario ID: ${scenarioMeta.id}`, pageWidth - 40, 56, { align: 'right' });
  }

  // Scenario Title & Summary
  let y = 118;
  doc.setTextColor(36, 27, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(title, contentWidth);
  doc.text(titleLines, 40, y);

  y += 18 + Math.max(0, titleLines.length - 1) * 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(91, 78, 112);
  const noticeLines = doc.splitTextToSize(
    'All costs are simulated using the fictional ABES Cloud rate card. Nothing is really charged.',
    contentWidth
  );
  doc.text(noticeLines, 40, y);
  y += 4 + noticeLines.length * 12;

  // Recommendation Box
  const serviceReason = `Service (${estimate.recommendation.serviceRuleId}): ${estimate.recommendation.serviceReason}`;
  const deploymentReason = `Deployment (${estimate.recommendation.deploymentRuleId}): ${estimate.recommendation.deploymentReason}`;
  const reasonWidth = contentWidth - 28;
  const serviceLines = doc.splitTextToSize(serviceReason, reasonWidth);
  const deploymentLines = doc.splitTextToSize(deploymentReason, reasonWidth);
  const recommendationLineCount = serviceLines.length + deploymentLines.length;
  const recommendationHeight = 58 + recommendationLineCount * 12;

  y += 16;
  doc.setFillColor(243, 232, 255);
  doc.roundedRect(40, y, contentWidth, recommendationHeight, 6, 6, 'F');
  doc.setTextColor(109, 40, 217);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `Recommended: ${estimate.recommendation.serviceModel}  |  Deployment: ${estimate.recommendation.deploymentModel}`,
    54,
    y + 22
  );
  let reasonY = y + 40;
  doc.setTextColor(36, 27, 53);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(serviceLines, 54, reasonY, { lineHeightFactor: 1.28 });
  reasonY += serviceLines.length * 12.16 + 4;
  doc.text(deploymentLines, 54, reasonY, { lineHeightFactor: 1.28 });

  // Workload Inputs Table
  y += recommendationHeight + 22;
  doc.setTextColor(109, 40, 217);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Workload Summary', 40, y);

  autoTable(doc, {
    startY: y + 8,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    showHead: 'everyPage',
    styles: { fontSize: 9, textColor: [36, 27, 53], cellPadding: 6, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [109, 40, 217], textColor: [255, 253, 240] },
    head: [['Users', 'Peak Traffic', 'Avg Traffic', 'Storage', 'Data Out', 'VM Size', 'OS Control', 'On Campus']],
    body: [[
      String(estimate.workload.users),
      `${estimate.trafficStats.peakRps} req/s`,
      `${estimate.trafficStats.avgRps} req/s`,
      `${estimate.workload.storageGb} GB`,
      `${estimate.workload.dataOutGb} GB`,
      estimate.workload.vmSize.toUpperCase(),
      estimate.workload.osControl ? 'Yes' : 'No',
      estimate.workload.dataOnCampus ? 'Yes' : 'No',
    ]],
  });

  // Monthly Cost Comparison Table
  y = doc.lastAutoTable.finalY + 24;
  doc.setTextColor(109, 40, 217);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. Monthly Cost Comparison (30-Day Month)', 40, y);

  autoTable(doc, {
    startY: y + 8,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    showHead: 'everyPage',
    styles: { fontSize: 9, textColor: [36, 27, 53], cellPadding: 6, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [109, 40, 217], textColor: [255, 253, 240] },
    head: [['Option', 'Compute / Sub', 'Storage', 'Data Transfer', 'Total Monthly']],
    body: estimate.costComparison.map((row) => [
      row.name,
      pdfInr(row.computeCost),
      pdfInr(row.storageCost),
      pdfInr(row.transferCost),
      pdfInr(row.totalMonthlyCost),
    ]),
  });

  // Mixed Plan & Break-Even Summary
  y = doc.lastAutoTable.finalY + 24;
  doc.setTextColor(109, 40, 217);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('3. Elasticity, Mixed Plan and Break-Even Summary', 40, y);

  const el = estimate.elasticity.selected;
  const beOnDemand = estimate.breakEven.vsOnDemandIaaS;
  const beText = beOnDemand
    ? beOnDemand.withinHorizon
      ? `Month ${beOnDemand.month} (${beOnDemand.exactMonth} exact)`
      : `After month ${estimate.breakEven.horizonMonths} (est. month ${beOnDemand.month})`
    : 'Never breaks even vs On-Demand IaaS';

  autoTable(doc, {
    startY: y + 8,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    showHead: 'everyPage',
    styles: { fontSize: 9, textColor: [36, 27, 53], cellPadding: 6, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [220, 38, 38], textColor: [255, 253, 240] },
    head: [['Metric', 'Value']],
    body: [
      ['Lowest Monthly Option', `${estimate.lowestCostOption.name} (${pdfInr(estimate.lowestCostOption.totalMonthlyCost)})`],
      ['Optimal Mixed Plan', `${estimate.mixedPlan.reservedInstances} reserved + up to ${estimate.mixedPlan.maxOnDemandBurstInstances} on-demand (${pdfInr(estimate.mixedPlan.totalMonthlyCost)}/mo)`],
      ['Over-Provisioning Waste Avoided', `${el.overProvisioningWastePct}% (${el.wastedInstanceHoursDay} instance-hours/day)`],
      ['Monthly Money Saved by Elastic Scaling', pdfInr(el.moneySavedByScalingMonthly)],
      ['SLA Breach Hours (1-hour scale-up delay)', `${el.slaBreachCount} hour(s)`],
      ['On-Premise Break-Even vs On-Demand IaaS', beText],
    ],
  });

  // SLA Breach Details (if any)
  if (el.slaBreaches.length > 0) {
    y = doc.lastAutoTable.finalY + 22;
    if (y > doc.internal.pageSize.getHeight() - 140) {
      doc.addPage();
      y = 50;
    }
    doc.setTextColor(220, 38, 38);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('4. SLA Breach Hours (Due to 1-Hour Scale-Up Delay)', 40, y);

    autoTable(doc, {
      startY: y + 8,
      margin: { left: 40, right: 40 },
      theme: 'grid',
      showHead: 'everyPage',
      styles: { fontSize: 8.5, textColor: [36, 27, 53], cellPadding: 5, overflow: 'linebreak', valign: 'middle' },
      headStyles: { fillColor: [220, 38, 38], textColor: [255, 253, 240] },
      head: [['Hour', 'Traffic', 'Active', 'Needed', 'Deficit', 'Impact']],
      body: el.slaBreaches.map((b) => [
        b.label,
        `${b.rps} req/s`,
        String(b.activeInstances),
        String(b.neededInstances),
        String(b.deficitInstances),
        `${b.targetDemandGapRps} req/s over 70% target`,
      ]),
    });
  }

  const safeFile = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cloudwise-report';
  doc.save(`${safeFile}.pdf`);
}
