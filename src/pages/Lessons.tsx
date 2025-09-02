import React from 'react';

const Lessons: React.FC = () => {
  return (
    <div className="page-content">
      <h1>Lessons</h1>
      <p>Welcome to the Lessons page! Here you can access your language learning lessons.</p>
      <div className="content-section">
        <h2>Available Lessons</h2>
        <ul>
          <li>Beginner Vocabulary</li>
          <li>Grammar Basics</li>
          <li>Conversation Practice</li>
          <li>Advanced Topics</li>
        </ul>
      </div>
    </div>
  );
};

export default Lessons;
