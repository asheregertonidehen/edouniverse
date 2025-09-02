import React from 'react';

const Profile: React.FC = () => {
  return (
    <div className="page-content">
      <h1>Profile</h1>
      <p>Manage your profile and track your learning progress.</p>
      <div className="content-section">
        <h2>Your Progress</h2>
        <div className="progress-stats">
          <div className="stat">
            <h3>Lessons Completed</h3>
            <p>25</p>
          </div>
          <div className="stat">
            <h3>Current Streak</h3>
            <p>7 days</p>
          </div>
          <div className="stat">
            <h3>Words Learned</h3>
            <p>156</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
