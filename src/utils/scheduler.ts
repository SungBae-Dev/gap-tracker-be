import * as cron from 'node-cron';
import { FundingRateService } from '../services/FundingRateService';

export class Scheduler {
  private tasks: Map<string, cron.ScheduledTask> = new Map();

  constructor(private fundingRateService: FundingRateService) {}

  startFundingRateCollection(): void {
    // Fetch funding rates every minute
    const task = cron.schedule('* * * * *', async () => {
      console.log('Fetching funding rates...');
      try {
        await this.fundingRateService.fetchAllFundingRates();
        console.log('Funding rates updated successfully');
      } catch (error) {
        console.error('Error updating funding rates:', error);
      }
    });

    this.tasks.set('funding-rates', task);
    
    // Fetch initial data
    this.fundingRateService.fetchAllFundingRates().catch(console.error);
  }

  stopAll(): void {
    this.tasks.forEach(task => task.stop());
    this.tasks.clear();
  }

  stop(taskName: string): void {
    const task = this.tasks.get(taskName);
    if (task) {
      task.stop();
      this.tasks.delete(taskName);
    }
  }
}