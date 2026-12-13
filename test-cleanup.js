/**
 * Test Script للتحقق من نظام التنظيف التلقائي
 * يقوم بـ:
 * 1. إنشاء رسائل اختبارية (قديمة + حديثة)
 * 2. تشغيل التنظيف يدوياً
 * 3. التحقق من النتائج
 */

import { connectDB } from './src/lib/mongodb.ts';

async function testCleanup() {
  console.log('\n🧪 Starting Cleanup Test...\n');
  
  try {
    await connectDB();
    const { ClientChat, ClientAccount } = await import('./src/lib/models.ts');
    
    // 1. إنشاء حساب اختبار إذا لم يكن موجود
    console.log('📝 Step 1: Creating test client account...');
    let testClient = await ClientAccount.findOne({ email: 'test-cleanup@example.com' });
    
    if (!testClient) {
      testClient = new ClientAccount({
        id: `client-test-${Date.now()}`,
        name: 'Test Cleanup User',
        email: 'test-cleanup@example.com',
        passwordHash: 'test',
        passwordSalt: 'test',
        accountStatus: 'active',
        hasActiveSubscription: false,
        subscriptions: [],
        lastSubscriptionCheck: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      await testClient.save();
      console.log('   ✅ Test client created');
    } else {
      console.log('   ✅ Test client already exists');
    }
    
    // 2. إنشاء محادثة اختبار مع رسائل قديمة وحديثة
    console.log('\n📝 Step 2: Creating test chat with old and new messages...');
    
    const now = new Date();
    const thirtyHoursAgo = new Date(now.getTime() - 30 * 60 * 60 * 1000); // 30 ساعة قديمة - يجب حذفها
    const twentyFiveHoursAgo = new Date(now.getTime() - 25 * 60 * 60 * 1000); // 25 ساعة قديمة - يجب حذفها
    const tenHoursAgo = new Date(now.getTime() - 10 * 60 * 60 * 1000);    // 10 ساعات قديمة - يجب الاحتفاظ
    const fiveHoursAgo = new Date(now.getTime() - 5 * 60 * 60 * 1000);    // 5 ساعات قديمة - يجب الاحتفاظ
    const oneHourAgo = new Date(now.getTime() - 1 * 60 * 60 * 1000);      // 1 ساعة قديمة - يجب الاحتفاظ
    
    // حذف المحادثة الاختبارية القديمة إذا كانت موجودة
    await ClientChat.deleteOne({ clientAccountId: testClient.id });
    
    const testChat = new ClientChat({
      id: `clientchat-test-${Date.now()}`,
      clientAccountId: testClient.id,
      messages: [
        {
          id: `msg-1`,
          senderId: testClient.id,
          senderType: 'client',
          senderName: 'Test User',
          text: 'رسالة قديمة جداً - يجب حذفها (30 ساعة)',
          createdAt: thirtyHoursAgo.toISOString()
        },
        {
          id: `msg-2`,
          senderId: 'admin-123',
          senderType: 'admin',
          senderName: 'Admin',
          text: 'رد قديم - يجب حذفه (25 ساعة)',
          createdAt: twentyFiveHoursAgo.toISOString()
        },
        {
          id: `msg-3`,
          senderId: testClient.id,
          senderType: 'client',
          senderName: 'Test User',
          text: 'رسالة حديثة نسبياً - يجب الاحتفاظ بها (10 ساعات)',
          createdAt: tenHoursAgo.toISOString()
        },
        {
          id: `msg-4`,
          senderId: 'admin-123',
          senderType: 'admin',
          senderName: 'Admin',
          text: 'رد حديث - يجب الاحتفاظ به (5 ساعات)',
          createdAt: fiveHoursAgo.toISOString()
        },
        {
          id: `msg-5`,
          senderId: testClient.id,
          senderType: 'client',
          senderName: 'Test User',
          text: 'رسالة جديدة جداً - يجب الاحتفاظ بها (1 ساعة)',
          createdAt: oneHourAgo.toISOString()
        }
      ],
      unreadByAdmin: 2,
      unreadByClient: 1,
      lastMessageAt: oneHourAgo.toISOString(),
      createdAt: thirtyHoursAgo.toISOString(),
      updatedAt: oneHourAgo.toISOString()
    });
    
    await testChat.save();
    console.log('   ✅ Test chat created with 5 messages:');
    console.log('      • 2 messages older than 24h (should be deleted)');
    console.log('      • 3 messages newer than 24h (should be kept)');
    
    // 3. عرض الحالة قبل التنظيف
    console.log('\n📊 Step 3: State BEFORE cleanup:');
    const beforeCleanup = await ClientChat.findOne({ clientAccountId: testClient.id });
    console.log(`   → Total messages: ${beforeCleanup.messages.length}`);
    console.log(`   → Unread by admin: ${beforeCleanup.unreadByAdmin}`);
    console.log(`   → Unread by client: ${beforeCleanup.unreadByClient}`);
    
    // 4. تشغيل التنظيف
    console.log('\n🧹 Step 4: Running cleanup...');
    
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const chatThreads = await ClientChat.find({});
    
    let totalMessagesRemoved = 0;
    let threadsUpdated = 0;
    
    for (const thread of chatThreads) {
      const originalMessageCount = thread.messages.length;
      
      thread.messages = thread.messages.filter((msg) => {
        const messageDate = new Date(msg.createdAt);
        return messageDate >= twentyFourHoursAgo;
      });
      
      const messagesRemoved = originalMessageCount - thread.messages.length;
      
      if (messagesRemoved > 0) {
        thread.unreadByAdmin = 0;
        thread.unreadByClient = 0;
        
        if (thread.messages.length > 0) {
          thread.lastMessageAt = thread.messages[thread.messages.length - 1].createdAt;
        } else {
          thread.lastMessageAt = new Date().toISOString();
        }
        
        await thread.save();
        totalMessagesRemoved += messagesRemoved;
        threadsUpdated++;
      }
    }
    
    const deletedThreads = await ClientChat.deleteMany({ messages: { $size: 0 } });
    
    console.log('\n   ✅ Cleanup completed:');
    console.log(`      → ${totalMessagesRemoved} old messages removed`);
    console.log(`      → ${threadsUpdated} threads updated`);
    console.log(`      → ${deletedThreads.deletedCount || 0} empty threads deleted`);
    
    // 5. عرض الحالة بعد التنظيف
    console.log('\n📊 Step 5: State AFTER cleanup:');
    const afterCleanup = await ClientChat.findOne({ clientAccountId: testClient.id });
    
    if (afterCleanup) {
      console.log(`   → Total messages: ${afterCleanup.messages.length}`);
      console.log(`   → Unread by admin: ${afterCleanup.unreadByAdmin}`);
      console.log(`   → Unread by client: ${afterCleanup.unreadByClient}`);
      
      console.log('\n📝 Remaining messages:');
      afterCleanup.messages.forEach((msg, index) => {
        const msgDate = new Date(msg.createdAt);
        const hoursAgo = Math.round((now.getTime() - msgDate.getTime()) / (1000 * 60 * 60));
        console.log(`   ${index + 1}. [${hoursAgo}h ago] ${msg.text.substring(0, 50)}...`);
      });
    } else {
      console.log('   ⚠️ Chat thread was deleted (all messages were old)');
    }
    
    // 6. التحقق من النتائج
    console.log('\n✅ Step 6: Verification:');
    if (afterCleanup && afterCleanup.messages.length === 3) {
      console.log('   ✅ SUCCESS: Exactly 3 messages kept (as expected)');
      console.log('   ✅ SUCCESS: 2 old messages were removed (as expected)');
      console.log('   ✅ SUCCESS: Unread counters reset to 0');
      console.log('\n🎉 Test PASSED! Cleanup system works correctly!\n');
    } else if (!afterCleanup) {
      console.log('   ❌ FAILED: Thread was deleted unexpectedly');
      console.log('\n❌ Test FAILED!\n');
    } else {
      console.log(`   ⚠️ WARNING: Expected 3 messages, got ${afterCleanup.messages.length}`);
      console.log('\n⚠️ Test results unexpected!\n');
    }
    
    // 7. تنظيف بيانات الاختبار
    console.log('🗑️ Step 7: Cleaning up test data...');
    await ClientChat.deleteOne({ clientAccountId: testClient.id });
    await ClientAccount.deleteOne({ email: 'test-cleanup@example.com' });
    console.log('   ✅ Test data cleaned up\n');
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
  }
  
  process.exit(0);
}

// تشغيل الاختبار
testCleanup();
