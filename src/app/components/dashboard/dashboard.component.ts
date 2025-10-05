import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ApiService } from '../../services/api.service';

import { ChartOptions, ChartData, Chart, registerables, Tooltip, Filler, ChartType } from 'chart.js'; 
import { NgChartsModule } from 'ng2-charts';
import { isPlatformBrowser, CommonModule } from '@angular/common';

const CHART_COLORS = {
    primary: 'rgb(105, 89, 205)',    
    secondary: 'rgb(54, 162, 235)',   
    tertiary: 'rgb(255, 159, 64)',    
    quaternary: 'rgb(75, 192, 192)',  
    textColor: '#e6e6e6',
    gridColor: '#2e2e2e',
    tooltipBg: 'rgba(33, 33, 33, 0.9)'
};

const getBarDataset = (label: string, color: string, data: number[]) => ({
    data: data,
    label: label,
    backgroundColor: color,
    borderColor: color,
    borderWidth: 1,
    borderRadius: 8,
    borderSkipped: false,
    barPercentage: 0.8,
    categoryPercentage: 0.8
});


const getLineDataset = (label: string, color: string, data: number[]) => ({
    data: data,
    label: label,
    borderColor: color,
    backgroundColor: color.replace('rgb', 'rgba').replace(')', ', 0.2)'), 
    borderWidth: 3,
    pointRadius: 5,
    pointBackgroundColor: color,
    tension: 0.4,
    fill: 'origin'
});



@Component({
  selector: 'app-dashboard',
 templateUrl: './dashboard.html',
 styleUrls: ['./dashboard.component.scss'],
 standalone: true,
 imports: [CommonModule, NgChartsModule]
})
export class DashboardComponent {
 isBrowser: boolean;
 isLoading = false;
 showCharts = false;
 statusMessage = '';


 pageViewsInference: string = '';
 exitRateInference: string = '';
 transitionInference: string = '';
 avgTimeInference: string = '';

 
 pageViewsData: ChartData<'bar'> = {
 labels: [],
 datasets: [getBarDataset('Page Views', CHART_COLORS.primary, [])]
 };

  exitRateData: ChartData<'bar'> = {
    labels: [],
    datasets: [getBarDataset('Exit Rate (%)', CHART_COLORS.secondary, [])]
  };

  pageTransitionsData: ChartData<'bar'> = {
    labels: [],
    datasets: [getBarDataset('Transitions', CHART_COLORS.tertiary, [])]
  };

  avgTimeOnPageData: ChartData<'line'> = {
    labels: [],
    datasets: [getLineDataset('Avg Time (s)', CHART_COLORS.quaternary, [])]
  };

 
  commonOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false, 
    animation: {
      duration: 1000,
      easing: 'easeOutQuart'
    },
    scales: {
      x: {
        grid: { display: false, color: CHART_COLORS.gridColor },
        ticks: { color: CHART_COLORS.textColor, font: { size: 12 } },
        title: { display: false }
      },
      y: {
        grid: { color: CHART_COLORS.gridColor },
        ticks: { color: CHART_COLORS.textColor, font: { size: 12 } },
        title: { display: false }
      }
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'end',
        labels: {
          color: CHART_COLORS.textColor,
          font: { size: 13, family: 'Inter, sans-serif' },
          usePointStyle: true,
          boxWidth: 8,
          padding: 15
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: CHART_COLORS.tooltipBg,
        titleColor: CHART_COLORS.textColor,
        bodyColor: CHART_COLORS.textColor,
        padding: 12,
        cornerRadius: 6,
        borderWidth: 0,
        displayColors: true,
        boxPadding: 4,
        animation: { duration: 150, easing: 'easeOutQuad' }, 
        callbacks: {
          label: function(context) {
            let label = context.dataset.label || '';
            if (label) {
                label += ': ';
            }
            if (context.parsed.y !== null) {
                if (context.dataset.label === 'Exit Rate (%)') {
                    label += new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(context.parsed.y / 100);
                } else if (context.dataset.label === 'Avg Time (s)') {
                    label += `${context.parsed.y.toFixed(1)}s`;
                } else {
                    label += new Intl.NumberFormat('en-US').format(context.parsed.y);
                }
            }
            return label;
          }
        }
      }
    }
  };

  pageViewsOptions: ChartOptions<'bar'> = this.commonOptions;

  exitRateOptions: ChartOptions<'bar'> = {
    ...this.commonOptions,
    scales: {
      ...this.commonOptions.scales,
      ['y']: { 
        ...this.commonOptions.scales?.['y'] as object, 
        max: 100, 
        ticks: { 
          callback: (value: any) => value + '%',
          color: CHART_COLORS.textColor
        }
      }
    }
  } as ChartOptions<'bar'>; 

  pageTransitionsOptions: ChartOptions<'bar'> = this.commonOptions;

 
  avgTimeOnPageOptions: ChartOptions<'line'> = this.commonOptions as ChartOptions<'line'>;

  constructor(
    private api: ApiService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {

    Chart.register(...registerables, Tooltip, Filler); 
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  runAnalysis() {
    if (!this.isBrowser) return;

    this.isLoading = true;
    this.showCharts = false;
    this.pageViewsInference = '';
    this.exitRateInference = '';
    this.transitionInference = '';
    this.avgTimeInference = '';
    this.statusMessage = 'Running analysis, please wait...';

    this.api.runAnalysis().subscribe({
      next: (res: any) => {
        this.statusMessage = ` ${res.message || 'Analysis successful'}`;

        try {
          this.prepareCharts(res);
          this.showCharts = true;
        } catch (e) {
          console.error('prepareCharts error:', e);
          this.statusMessage = 'Analysis completed but failed to prepare charts.';
          this.showCharts = false;
        }
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Error fetching analysis:', err);
        this.statusMessage = 'An error occurred while running the analysis.';
        this.isLoading = false;
        this.showCharts = false;
      }
    });
  }

  prepareCharts(data: any) {
    const pagePerf = Array.isArray(data?.pagePerformance) ? data.pagePerformance : [];
    if (pagePerf.length === 0) {
      this.statusMessage = 'Analysis complete, but no page data was found to display.';
      this.showCharts = false;
      return;
    }

    const sorted = [...pagePerf].sort((a: any, b: any) => (b.pageviews || 0) - (a.pageviews || 0));
    const topPages = sorted.slice(0, 5);

    const labels = topPages.map((p: any) => p.page_path || '(unknown)');

  	this.pageViewsData = {
  	   ...this.pageViewsData,
  	   labels,
  	   datasets: [getBarDataset('Page Views', CHART_COLORS.primary,
  	     topPages.map((p: any) => Number(p.pageviews || 0)))]
  	};
  	this.pageViewsData = { ...this.pageViewsData }; 

  	this.exitRateData = {
  	   ...this.exitRateData,
  	   labels,
  	   datasets: [getBarDataset('Exit Rate (%)', CHART_COLORS.secondary,
  	     topPages.map((p: any) => {
  	       const r = Number(p.exit_rate ?? 0);
  	       return Number((r * 100).toFixed(2));
  	     }))]
  	};
  	this.exitRateData = { ...this.exitRateData }; 

  	let transitionsLabels = labels;
  	let transitionsData = topPages.map((p: any) => Number(p.transitions || 0));
  	if (Array.isArray(data?.pageTransitions) && data.pageTransitions.length > 0) {
  	   const tx = data.pageTransitions.slice(0, 5);
  	   transitionsLabels = tx.map((t: any) => t.from_page + ' → ' + t.to_page);
  	   transitionsData = tx.map((t: any) => Number(t.transition_count || 0));
  	}

  	this.pageTransitionsData = {
  	   labels: transitionsLabels,
  	   datasets: [getBarDataset('Page Transitions', CHART_COLORS.tertiary, transitionsData)]
  	};
  	this.pageTransitionsData = { ...this.pageTransitionsData }; 


  	const avgTimes = topPages.map((p: any) => Number(p.avg_time_on_page_s || 0));
  	this.avgTimeOnPageData = {
  	   labels,
  	   datasets: [getLineDataset('Avg Time (s)', CHART_COLORS.quaternary, avgTimes)]
  	};
  	this.avgTimeOnPageData = { ...this.avgTimeOnPageData }; 

  	// Generate inferences
  	this.generateInferences(topPages, transitionsLabels, transitionsData, avgTimes);
  }

  generateInferences(topPages: any[], transitionLabels: string[], transitionData: number[], avgTimes: number[]) {
    if (!topPages || topPages.length === 0) return;

    const mostViewed = topPages.reduce((prev, cur) => (prev.pageviews > cur.pageviews ? prev : cur));
    this.pageViewsInference = `The page '${mostViewed.page_path}' receives the highest traffic (${new Intl.NumberFormat().format(mostViewed.pageviews || 0)} views), indicating it is a primary entry point or highly valuable content.`;

    const highestExit = topPages.reduce((prev, cur) => (prev.exit_rate > cur.exit_rate ? prev : cur));
    this.exitRateInference = `The page '${highestExit.page_path}' has a high exit rate of ${((highestExit.exit_rate || 0) * 100).toFixed(1)}%, suggesting friction or completion on this page.`;

    if (transitionLabels && transitionLabels.length > 0) {
      const maxIdx = transitionData.indexOf(Math.max(...transitionData));
      if (maxIdx >= 0 && transitionLabels[maxIdx]) {
        this.transitionInference = `The top user flow is ${transitionLabels[maxIdx]} with ${new Intl.NumberFormat().format(transitionData[maxIdx])} transitions. This path should be prioritized for optimization.`;
      } else {
        this.transitionInference = 'No prominent transition flows were identified in the top pages data for analysis.';
      }
    } else {
      this.transitionInference = 'Transition data is not available to calculate key user flows.';
    }

    if (avgTimes && avgTimes.length > 0) {
      const avg = (avgTimes.reduce((s, v) => s + v, 0) / avgTimes.length) || 0;
      this.avgTimeInference = `Across the key funnel pages, the average time spent is approximately ${avg.toFixed(1)} seconds, suggesting content consumption is moderate.`;
    } else {
      this.avgTimeInference = 'Average time-on-page data is unavailable for key funnel pages.';
    }
  }
}
