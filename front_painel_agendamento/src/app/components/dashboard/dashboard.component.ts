import { Component } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-dashboard',
  template: `
    <app-navbar></app-navbar>

    <div class="container mt-4">
      <div class="card border-0 shadow-sm p-4">
        <h2>Dashboard</h2>
        <p class="text-muted mb-0">Área administrativa.</p>
      </div>
    </div>
  `
})
export class DashboardComponent {}
