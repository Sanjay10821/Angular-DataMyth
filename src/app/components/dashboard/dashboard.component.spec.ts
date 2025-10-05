import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardComponent } from './dashboard.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ApiService } from '../../services/api.service';

class MockApiService {
  runAnalysis() {
    return {
      subscribe: (callbacks: any) => {
        callbacks.next({
          status: 'success',
          message: 'Analysis completed',
          pagePerformance: [
            { page_path: '/home', pageviews: 100, exit_rate: 0.1 },
            { page_path: '/about', pageviews: 50, exit_rate: 0.2 },
          ],
        });
      },
    };
  }
}

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DashboardComponent],
      imports: [HttpClientTestingModule],
      providers: [{ provide: ApiService, useClass: MockApiService }],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });


  it('should create the dashboard component', () => {
    expect(component).toBeTruthy();
  });

  it('should update statusMessage after running analysis', () => {
    expect(component.statusMessage).toBe('success: Analysis completed');
  });


  it('should populate pageViewsData correctly', () => {
    expect(component.pageViewsData.labels).toEqual(['/home', '/about']);
    expect(component.pageViewsData.datasets[0].data).toEqual([100, 50]);
  });

  
  it('should populate exitRateData correctly', () => {
    expect(component.exitRateData.labels).toEqual(['/home', '/about']);
    expect(component.exitRateData.datasets[0].data).toEqual([10, 20]); 
  });
});
